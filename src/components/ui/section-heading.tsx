export function SectionHeading({
  eyebrow,
  title,
  lede,
}: {
  eyebrow: string;
  title: string;
  lede?: string;
}) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-semibold tracking-[0.14em] text-accent uppercase">{eyebrow}</p>
      <h2 className="mt-3 font-display text-4xl leading-tight tracking-tight sm:text-[2.75rem]">
        {title}
      </h2>
      {lede && <p className="mt-4 text-base leading-relaxed text-ink-2">{lede}</p>}
    </div>
  );
}
