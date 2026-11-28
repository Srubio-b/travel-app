type MarqueeItem = {
  label: string;
  country?: string;
};

/**
 * Full-width editorial ticker pairing destination names and countries in an
 * infinitely looping, GPU-composited CSS strip that pauses on hover.
 */
export function EditorialMarquee({ items }: { items: MarqueeItem[] }) {
  if (items.length === 0) return null;

  const renderGroup = (prefix: string, ariaHidden?: boolean) => (
    <div aria-hidden={ariaHidden} className="flex shrink-0 items-center gap-10 pr-10">
      {items.map((item, idx) => (
        <div key={`${prefix}-${item.label}-${idx}`} className="flex items-center gap-10">
          <span className="inline-flex items-baseline gap-2.5 text-sm sm:text-base">
            <span className="font-display font-semibold tracking-tight text-fg">{item.label}</span>
            {item.country ? (
              <span className="font-serif text-lg italic text-muted">{item.country}</span>
            ) : null}
          </span>
          <span aria-hidden="true" className="h-1 w-1 shrink-0 rounded-full bg-fg/25" />
        </div>
      ))}
    </div>
  );

  return (
    <div className="overflow-hidden border-y border-border/70 bg-surface py-4 select-none">
      <div className="marquee-track flex w-max transform-gpu animate-marquee whitespace-nowrap will-change-transform">
        {renderGroup("a")}
        {renderGroup("b", true)}
      </div>
    </div>
  );
}
