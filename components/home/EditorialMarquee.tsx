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
    <div aria-hidden={ariaHidden} className="flex shrink-0 items-center gap-12 pr-12">
      {items.map((item, idx) => (
        <div key={`${prefix}-${item.label}-${idx}`} className="flex items-center gap-12">
          <span className="inline-flex items-baseline gap-2.5 text-sm sm:text-base">
            <span className="font-display font-semibold tracking-tight text-fg">{item.label}</span>
            {item.country ? (
              <span className="text-sm font-normal text-muted">{item.country}</span>
            ) : null}
          </span>
          <span aria-hidden="true" className="h-3.5 w-px shrink-0 bg-border" />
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
