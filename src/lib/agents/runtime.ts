import "server-only";
import { z } from "zod";
import type {
  ChatCompletionMessageFunctionToolCall,
  ChatCompletionMessageParam,
  ChatCompletionTool,
} from "openai/resources/chat/completions";
import { getLlmClient, modelFor } from "@/lib/llm/client";
import { readUsage } from "@/lib/llm/usage";
import { addUsage, emptyUsage } from "./usage";
import type { AgentDefinition, RunContext, ToolDefinition, Usage } from "./types";

const SUBMIT_TOOL = "submit_result";
const DEFAULT_MAX_TURNS = 8;
/** Extra submit-only turns to fix a final submission that failed validation. */
const REPAIR_TURNS = 2;
const DEFAULT_MAX_TOKENS = 10_000;
/** Tool output sent back to the model is capped to keep token spend predictable. */
const MAX_TOOL_CONTENT_CHARS = 6000;

const RUNTIME_RULES = `
Working rules:
- Before each tool call, write ONE short sentence (max 20 words) saying what you are about to check and why. It is shown live to the user.
- Ground every claim in the RFP text or a tool result. Never invent facts about the client.
- When you are done, call the \`${SUBMIT_TOOL}\` tool exactly once with your final result. Do not write the result as plain text.`;

export class AgentError extends Error {
  constructor(
    readonly agent: string,
    message: string,
  ) {
    super(`${agent}: ${message}`);
    this.name = "AgentError";
  }
}

/** Converts a zod schema into the JSON-schema shape the chat API expects. */
function toParameters(schema: z.ZodType): Record<string, unknown> {
  const json = z.toJSONSchema(schema) as Record<string, unknown>;
  delete json.$schema;
  return json;
}

function toChatTool(tool: ToolDefinition): ChatCompletionTool {
  return {
    type: "function",
    function: {
      name: tool.name,
      description: tool.description,
      parameters: toParameters(tool.parameters),
    },
  };
}

function formatIssues(error: z.ZodError): string {
  return error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`).join("; ");
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw || "{}");
  } catch {
    return undefined;
  }
}

function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max)}\n…[truncated]`;
}

/**
 * Runs one agent: it plans, calls tools, acts on their results, and finishes by
 * calling `submit_result` with output that must pass the agent's zod schema.
 * Invalid output is sent back to the model to fix, within the turn limit.
 */
export async function runAgent<TOutput extends z.ZodType>(
  agent: AgentDefinition<TOutput>,
  task: string,
  ctx: RunContext,
): Promise<{ output: z.infer<TOutput>; usage: Usage }> {
  const client = getLlmClient();
  const model = modelFor(agent.tier);
  const maxTurns = agent.maxTurns ?? DEFAULT_MAX_TURNS;
  const toolsByName = new Map(agent.tools.map((t) => [t.name, t]));
  const usage = emptyUsage();

  const submitTool: ChatCompletionTool = {
    type: "function",
    function: {
      name: SUBMIT_TOOL,
      description: "Submit your final result. Call exactly once, when your work is complete.",
      parameters: toParameters(agent.output),
    },
  };
  const tools: ChatCompletionTool[] = [...agent.tools.map(toChatTool), submitTool];

  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: `${agent.systemPrompt.trim()}\n${RUNTIME_RULES}` },
    { role: "user", content: task },
  ];

  ctx.emit({ type: "agent_start", agent: agent.id, task: firstLine(task) });

  // After the work budget, a short repair window where the agent may only submit,
  // so a submission that fails validation on the last turn can still be fixed.
  for (let turn = 1; turn <= maxTurns + REPAIR_TURNS; turn++) {
    if (ctx.signal.aborted) throw new AgentError(agent.name, "run was cancelled");

    // Only the submit tool is offered from the last work turn on, so the agent must finish.
    // (Forced tool_choice isn't supported by every model behind the gateway.)
    const isLastTurn = turn >= maxTurns;
    if (turn === maxTurns) {
      messages.push({
        role: "user",
        content: `This is your final turn. Call \`${SUBMIT_TOOL}\` now with your best result from the work so far.`,
      });
    }
    const { data, response } = await client.chat.completions
      .create(
        {
          model,
          messages,
          tools: isLastTurn ? [submitTool] : tools,
          max_tokens: agent.maxTokens ?? DEFAULT_MAX_TOKENS,
        },
        { signal: ctx.signal },
      )
      .withResponse();

    const callUsage = readUsage(response.headers, data.usage);
    addUsage(usage, callUsage);
    addUsage(ctx.usage, callUsage);

    const choice = data.choices[0];
    if (process.env.DEBUG_AGENTS) {
      console.debug(
        `[debug] ${agent.id} turn ${turn}: finish=${choice?.finish_reason} out=${data.usage?.completion_tokens}`,
      );
    }
    const message = choice?.message;
    if (!message) throw new AgentError(agent.name, "empty response from model");

    // Output hit max_tokens: any tool call is truncated JSON, so discard it and ask for less.
    if (choice.finish_reason === "length") {
      messages.push({ role: "assistant", content: message.content || "(output cut off)" });
      messages.push({
        role: "user",
        content:
          "Your last response was cut off because it was too long. Be more concise: fewer items and shorter text.",
      });
      continue;
    }

    const text = message.content?.trim();
    if (text) ctx.emit({ type: "thought", agent: agent.id, text });

    const toolCalls = (message.tool_calls ?? []).filter(
      (c): c is ChatCompletionMessageFunctionToolCall => c.type === "function",
    );

    if (toolCalls.length === 0) {
      messages.push({ role: "assistant", content: message.content ?? "" });
      messages.push({
        role: "user",
        content: `Continue. When finished, call \`${SUBMIT_TOOL}\` with your result.`,
      });
      continue;
    }

    messages.push({ role: "assistant", content: message.content ?? null, tool_calls: toolCalls });

    // Run independent tool calls from the same turn in parallel.
    const results = await Promise.all(
      toolCalls.map((call) => executeCall(call, agent, toolsByName, ctx)),
    );

    for (const [i, result] of results.entries()) {
      if (result.kind === "submitted") {
        ctx.emit({ type: "agent_output", agent: agent.id, output: result.output, usage });
        return { output: result.output as z.infer<TOutput>, usage };
      }
      messages.push({ role: "tool", tool_call_id: toolCalls[i].id, content: result.content });
    }
  }

  throw new AgentError(
    agent.name,
    `did not submit a valid result within ${maxTurns + REPAIR_TURNS} turns`,
  );
}

type CallOutcome = { kind: "submitted"; output: unknown } | { kind: "content"; content: string };

async function executeCall(
  call: ChatCompletionMessageFunctionToolCall,
  agent: AgentDefinition,
  toolsByName: Map<string, ToolDefinition>,
  ctx: RunContext,
): Promise<CallOutcome> {
  const name = call.function.name;
  const rawArgs = parseJson(call.function.arguments);

  if (name === SUBMIT_TOOL) {
    const parsed = agent.output.safeParse(rawArgs);
    if (parsed.success) return { kind: "submitted", output: parsed.data };
    if (process.env.DEBUG_AGENTS) {
      console.debug(`[debug] ${agent.id} submit rejected: ${formatIssues(parsed.error)}`);
    }
    return {
      kind: "content",
      content: `Result rejected, fix these fields and call ${SUBMIT_TOOL} again: ${formatIssues(parsed.error)}`,
    };
  }

  const tool = toolsByName.get(name);
  if (!tool) return { kind: "content", content: `Unknown tool "${name}".` };

  const args = tool.parameters.safeParse(rawArgs);
  if (!args.success) {
    return { kind: "content", content: `Invalid arguments: ${formatIssues(args.error)}` };
  }

  ctx.emit({
    type: "tool_call",
    agent: agent.id,
    callId: call.id,
    tool: name,
    label: tool.label(args.data),
    args: args.data,
  });

  try {
    const result = await tool.execute(args.data, ctx);
    ctx.emit({
      type: "tool_result",
      agent: agent.id,
      callId: call.id,
      tool: name,
      ok: result.ok,
      summary: result.summary,
    });
    return { kind: "content", content: truncate(result.content, MAX_TOOL_CONTENT_CHARS) };
  } catch (error) {
    const message = error instanceof Error ? error.message : "tool failed";
    ctx.emit({
      type: "tool_result",
      agent: agent.id,
      callId: call.id,
      tool: name,
      ok: false,
      summary: `Failed: ${message}`,
    });
    return { kind: "content", content: `Tool error: ${message}. Try another approach.` };
  }
}

function firstLine(text: string): string {
  return truncate(text.split("\n")[0] ?? "", 160);
}
