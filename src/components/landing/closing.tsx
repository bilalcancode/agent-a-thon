import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";
import { REPO_URL } from "@/lib/site";

export function CallToAction() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-20">
      <div className="relative overflow-hidden rounded-3xl bg-ink px-8 py-14 text-paper sm:px-14">
        <div
          aria-hidden
          className="absolute -top-24 -right-24 size-80 rounded-full bg-accent/40 blur-3xl"
        />
        <div className="relative max-w-2xl">
          <h2 className="font-display text-4xl leading-tight sm:text-5xl">
            Have a real RFP on your desk?
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-paper/75">
            Paste any public RFP and the team works it live: requirements, research, solution,
            price, red-team review and a bid decision.
          </p>
          <ButtonLink href="/bid/new" size="lg" variant="secondary" className="mt-8">
            Run the agents live <ArrowRight className="size-4" />
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-10 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Logo />
          <span className="hidden sm:inline">Built for SSI Agent-A-Thon 2026</span>
        </div>
        <p className="max-w-md text-xs leading-relaxed sm:text-right">
          Sample RFPs and organisations are fictional. Research uses public Wikipedia data.{" "}
          <a
            href={REPO_URL}
            className="underline underline-offset-2 hover:text-ink"
            target="_blank"
            rel="noreferrer"
          >
            Source on GitHub
          </a>
        </p>
      </div>
    </footer>
  );
}
