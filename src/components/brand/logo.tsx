import Link from "next/link";

/** Wordmark: a stacked-pages mark (an RFP under review) and the name. */
export function Logo() {
  return (
    <Link href="/" className="group inline-flex items-center gap-2.5" aria-label="BidRoom home">
      <svg viewBox="0 0 28 28" className="size-7" aria-hidden>
        <rect x="7" y="3" width="16" height="20" rx="3" className="fill-accent/15" />
        <rect x="4" y="6" width="16" height="20" rx="3" className="fill-ink" />
        <path
          d="M8 12h8M8 16h8M8 20h5"
          className="stroke-paper"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx="21" cy="21" r="4.5" className="fill-accent stroke-paper" strokeWidth="1.5" />
        <path
          d="m19 21 1.4 1.4L23 19.8"
          className="stroke-paper"
          strokeWidth="1.4"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="text-[17px] font-semibold tracking-tight">BidRoom</span>
    </Link>
  );
}
