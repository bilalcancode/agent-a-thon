import type { ReactNode } from "react";
import { cn } from "@/lib/ui/cn";

type Tone = "neutral" | "accent" | "pass" | "caution" | "danger";

const tones: Record<Tone, string> = {
  neutral: "bg-sunken text-ink-2 ring-line",
  accent: "bg-accent-soft text-accent ring-accent/15",
  pass: "bg-pass-soft text-pass ring-pass/15",
  caution: "bg-caution-soft text-caution ring-caution/15",
  danger: "bg-danger-soft text-danger ring-danger/15",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
