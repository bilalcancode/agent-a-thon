import { Logo } from "@/components/brand/logo";
import { StatusPill } from "@/components/brand/status-pill";
import { REPO_URL } from "@/lib/site";

const NAV = [
  { href: "#samples", label: "Sample RFPs" },
  { href: "#team", label: "The team" },
  { href: "#how", label: "How it works" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-paper/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Logo />
        <nav className="hidden items-center gap-7 text-sm text-ink-2 md:flex" aria-label="Main">
          {NAV.map((item) => (
            <a key={item.href} href={item.href} className="transition-colors hover:text-ink">
              {item.label}
            </a>
          ))}
          <a
            href={REPO_URL}
            className="transition-colors hover:text-ink"
            target="_blank"
            rel="noreferrer"
          >
            Source
          </a>
        </nav>
        <StatusPill />
      </div>
    </header>
  );
}
