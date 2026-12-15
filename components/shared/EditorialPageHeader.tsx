import Image from "next/image";
import type { ReactNode } from "react";
import { PageEntrance } from "@/components/shared/PageEntrance";
import { PhotoCreditBadge } from "@/components/shared/PhotoCreditBadge";

type EditorialPageHeaderProps = {
  eyebrow?: string;
  title: string;
  subtitle: string;
  backgroundImageSrc?: string;
  photoCredit?: {
    author?: string | null;
    source?: string;
  };
  metaBadge?: ReactNode;
};

/**
 * Full-bleed dark-oceanic editorial banner for public catalog & discovery pages
 * (/paquetes, /destinos, /guias), designed to sit seamlessly beneath the floating
 * transparent header with clear royalty-free photography and subtle attribution.
 */
export function EditorialPageHeader({
  eyebrow,
  title,
  subtitle,
  backgroundImageSrc,
  photoCredit,
  metaBadge,
}: EditorialPageHeaderProps) {
  return (
    <PageEntrance>
      <section className="relative overflow-hidden bg-gradient-to-br from-[#071619] via-[#0c2930] to-[#061316] pb-16 pt-28 text-white sm:pb-20 sm:pt-36">
        {backgroundImageSrc ? (
          <div data-enter="media" className="pointer-events-none absolute inset-0">
            <Image
              src={backgroundImageSrc}
              alt=""
              fill
              priority
              quality={88}
              sizes="100vw"
              className="object-cover opacity-60"
            />
          </div>
        ) : null}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#061316]/90 via-[#061316]/40 to-[#061316]/55"
        />

        {photoCredit ? (
          <PhotoCreditBadge author={photoCredit.author} source={photoCredit.source} />
        ) : null}

        <div className="container-page relative z-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <header className="max-w-2xl">
            {eyebrow ? (
              <p data-enter="kicker" className="font-serif text-lg italic text-amber-200/95">
                {eyebrow}
              </p>
            ) : null}
            <h1
              data-enter="title"
              className="mt-1 font-display text-[clamp(2.25rem,4.8vw,3.75rem)] font-bold leading-[1.06] tracking-[-0.025em] text-white text-balance"
            >
              {title}
            </h1>
            <p
              data-enter="subtitle"
              className="mt-3 text-base leading-relaxed text-white/85 sm:text-lg"
            >
              {subtitle}
            </p>
          </header>

          {metaBadge ? (
            <div data-enter="item" className="shrink-0">
              {metaBadge}
            </div>
          ) : null}
        </div>
      </section>
    </PageEntrance>
  );
}
