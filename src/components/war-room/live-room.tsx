"use client";

import { ArrowLeft, ArrowRight, CircleAlert, Clock, DollarSign, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { Button, ButtonLink } from "@/components/ui/button";
import { MAX_RFP_CHARS } from "@/lib/bid/state";
import { useAvailability } from "@/lib/client/use-availability";
import type { SampleRfp } from "@/lib/samples";
import { cn } from "@/lib/ui/cn";
import { useLiveRun } from "./use-bid-run";
import { WarRoom } from "./war-room";

const MIN_RFP_CHARS = 200;

/** Paste an RFP, then watch the agents work it live. */
export function LiveRoom({ examples }: { examples: Pick<SampleRfp, "id" | "title" | "text">[] }) {
  const { view, start, cancel } = useLiveRun();
  const availability = useAvailability();
  const [title, setTitle] = useState("");
  const [rfpText, setRfpText] = useState("");

  if (view.status !== "idle") {
    const failed = view.status === "failed";
    const banner = failed ? (
      <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-caution/20 bg-caution-soft px-5 py-2.5 text-sm text-caution">
        <CircleAlert className="size-4" />
        <span className="flex-1">{view.error}</span>
        <Link href="/#samples" className="font-medium underline underline-offset-2">
          Watch a recorded run
        </Link>
      </div>
    ) : undefined;
    const controls =
      view.status === "running" ? (
        <Button variant="secondary" size="sm" onClick={cancel}>
          Stop run
        </Button>
      ) : (
        <Button variant="secondary" size="sm" onClick={() => start(title, rfpText)}>
          Run again
        </Button>
      );
    return (
      <WarRoom view={view} subtitle="Live run on your RFP" controls={controls} banner={banner} />
    );
  }

  const length = rfpText.trim().length;
  const valid = title.trim().length > 0 && length >= MIN_RFP_CHARS && length <= MAX_RFP_CHARS;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (valid) start(title.trim(), rfpText.trim());
  };

  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-4xl items-center gap-4 px-6">
          <Link
            href="/"
            className="inline-flex size-8 items-center justify-center rounded-full text-ink-2 ring-1 ring-line hover:bg-surface"
            aria-label="Back to home"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <Logo />
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-12">
        <p className="text-xs font-semibold tracking-[0.14em] text-accent uppercase">Live run</p>
        <h1 className="mt-3 font-display text-5xl leading-tight">Put the team on your RFP.</h1>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-ink-2">
          Paste the text of any public RFP. Six agents will analyse it, research the client, design
          and price a solution, red-team it and make the bid decision, live.
        </p>

        <ul className="mt-8 grid gap-3 text-sm text-ink-2 sm:grid-cols-3">
          <Fact icon={<Clock className="size-4" />} text="About 6 minutes, stage by stage" />
          <Fact
            icon={<DollarSign className="size-4" />}
            text="Real model calls, about $0.55 a run"
          />
          <Fact
            icon={<ShieldCheck className="size-4" />}
            text="Public or made-up text only, never client data"
          />
        </ul>

        {availability === "replay" && (
          <div className="mt-8 flex flex-wrap items-center gap-3 rounded-xl bg-caution-soft px-4 py-3 text-sm text-caution ring-1 ring-caution/15">
            <CircleAlert className="size-4 shrink-0" />
            <span className="flex-1">
              Live runs are paused right now: the shared model budget is reserved. The recorded runs
              are real agent runs and show everything the team does.
            </span>
            <Link href="/#samples" className="font-medium underline underline-offset-2">
              Watch a recorded run
            </Link>
          </div>
        )}

        <form onSubmit={submit} className="mt-10 space-y-5">
          <div>
            <label htmlFor="title" className="text-sm font-medium">
              Opportunity name
            </label>
            <input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              placeholder="e.g. Citizen Services Portal Modernization"
              className="mt-2 h-11 w-full rounded-xl bg-surface px-4 text-[15px] ring-1 ring-line outline-none placeholder:text-faint focus:ring-2 focus:ring-accent"
            />
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <label htmlFor="rfp" className="text-sm font-medium">
                RFP text
              </label>
              <span
                className={cn(
                  "font-mono text-xs",
                  length > MAX_RFP_CHARS ? "text-danger" : "text-muted",
                )}
              >
                {length.toLocaleString()} / {MAX_RFP_CHARS.toLocaleString()}
              </span>
            </div>
            <textarea
              id="rfp"
              value={rfpText}
              onChange={(e) => setRfpText(e.target.value)}
              rows={14}
              placeholder="Paste the RFP: background, scope of work, requirements, timeline, budget and evaluation criteria…"
              className="mt-2 w-full resize-y rounded-xl bg-surface p-4 font-mono text-[13px] leading-relaxed ring-1 ring-line outline-none placeholder:font-sans placeholder:text-faint focus:ring-2 focus:ring-accent"
            />
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
              <span>No RFP to hand? Load an example:</span>
              {examples.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    setTitle(ex.title);
                    setRfpText(ex.text);
                  }}
                  className="rounded-full bg-surface px-2.5 py-1 font-medium text-ink-2 ring-1 ring-line hover:text-ink hover:ring-ink/30"
                >
                  {ex.title}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Button type="submit" size="lg" disabled={!valid || availability !== "live"}>
              Run the agents live <ArrowRight className="size-4" />
            </Button>
            <ButtonLink href="/#samples" variant="ghost" size="lg">
              or watch a recorded run
            </ButtonLink>
          </div>
          {!valid && length > 0 && length < MIN_RFP_CHARS && (
            <p className="text-xs text-muted">The RFP needs at least {MIN_RFP_CHARS} characters.</p>
          )}
        </form>
      </main>
    </div>
  );
}

function Fact({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <li className="flex items-center gap-2.5 rounded-xl bg-surface px-4 py-3 ring-1 ring-line">
      <span className="text-accent">{icon}</span>
      {text}
    </li>
  );
}
