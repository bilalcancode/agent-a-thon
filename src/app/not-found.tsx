import { Logo } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-24 text-center">
      <Logo />
      <h1 className="font-display text-4xl">We couldn&apos;t find that bid.</h1>
      <p className="max-w-md text-ink-2">
        It may have moved. Pick one of the sample RFPs, or run the agents on your own.
      </p>
      <div className="flex gap-3">
        <ButtonLink href="/#samples">See sample RFPs</ButtonLink>
        <ButtonLink href="/bid/new" variant="secondary">
          Run the agents live
        </ButtonLink>
      </div>
    </main>
  );
}
