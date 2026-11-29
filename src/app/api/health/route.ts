import { connection } from "next/server";
import { hasLiveGateway } from "@/lib/env";
import { getLlmClient, modelFor } from "@/lib/llm/client";
import { isWithinLiveBudget } from "@/lib/llm/usage";

/**
 * Reports whether the LiteLLM gateway is reachable. Never echoes secrets:
 * the response only says which mode the app is in.
 */
export async function GET() {
  await connection();

  if (!hasLiveGateway()) {
    return Response.json({ status: "ok", mode: "replay", gateway: "not_configured" });
  }

  try {
    const models = await getLlmClient().models.list();
    const available = new Set(models.data.map((m) => m.id));
    return Response.json({
      status: "ok",
      // Live runs stop once the spend guard trips; recorded runs keep working.
      mode: isWithinLiveBudget() ? "live" : "replay",
      gateway: "reachable",
      models: {
        smart: available.has(modelFor("smart")),
        fast: available.has(modelFor("fast")),
      },
    });
  } catch {
    return Response.json(
      { status: "degraded", mode: "replay", gateway: "unreachable" },
      { status: 503 },
    );
  }
}
