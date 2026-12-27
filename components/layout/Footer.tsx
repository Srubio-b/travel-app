import { getTranslations } from "next-intl/server";
import { Link } from "@/lib/i18n/navigation";
import { Logo } from "@/components/shared/Logo";
import { WhatsAppButton } from "@/components/shared/WhatsAppButton";
import {
  IconFacebook,
  IconInstagram,
  IconMail,
  IconMapPin,
  IconTikTok,
} from "@/components/shared/Icons";
import {
  AGENCY_EMAIL,
  AGENCY_NAME,
  AGENCY_RNT,
  FACEBOOK_URL,
  GOOGLE_REVIEWS_URL,
  INSTAGRAM_URL,
  TIKTOK_URL,
} from "@/lib/config/site";

export async function Footer() {
  const [tFooter, tNav] = await Promise.all([getTranslations("footer"), getTranslations("nav")]);

  const socialLinks = [
    { network: "Instagram", href: INSTAGRAM_URL, Icon: IconInstagram },
    { network: "Facebook", href: FACEBOOK_URL, Icon: IconFacebook },
    { network: "TikTok", href: TIKTOK_URL, Icon: IconTikTok },
  ].filter((item) => Boolean(item.href));

  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <div className="container-page py-14 sm:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand column */}
          <div className="space-y-4 lg:col-span-2">
            <Logo />
            <p className="max-w-md text-sm leading-relaxed text-muted">{tFooter("tagline")}</p>
            <div className="pt-1">
              <WhatsAppButton variant="outline" label={tFooter("whatsappDirect")} />
            </div>
            <div className="flex flex-col gap-2 pt-1 text-sm">
              <a
                href={`mailto:${AGENCY_EMAIL}`}
                className="inline-flex w-fit items-center gap-2 text-muted transition-colors hover:text-primary"
              >
                <IconMail className="h-4 w-4 shrink-0" />
                <span>{AGENCY_EMAIL}</span>
              </a>
              {GOOGLE_REVIEWS_URL && (
                <a
                  href={GOOGLE_REVIEWS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-fit items-center gap-2 text-muted transition-colors hover:text-primary"
                >
                  <IconMapPin className="h-4 w-4 shrink-0" />
                  <span>{tFooter("googleReviewsLink")}</span>
                </a>
              )}
            </div>
            {socialLinks.length > 0 && (
              <div
                className="flex flex-wrap items-center gap-2.5 pt-1"
                aria-label={tFooter("followUs")}
              >
                {socialLinks.map(({ network, href, Icon }) => (
                  <a
                    key={network}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={tFooter("socialAria", { network })}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface-subtle/60 text-muted transition-colors hover:border-primary/40 hover:text-primary"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Explore */}
          <div className="space-y-3">
            <h2 className="font-display text-sm font-semibold text-fg">
              {tFooter("exploreTitle")}
            </h2>
            <nav aria-label="Footer explore" className="flex flex-col gap-2.5 text-sm">
              <Link
                href="/paquetes"
                transitionTypes={["nav-forward"]}
                className="text-muted transition-colors hover:text-primary"
              >
                {tFooter("allPackages")}
              </Link>
              <Link
                href="/paquetes?tipo=nacional"
                transitionTypes={["nav-forward"]}
                className="text-muted transition-colors hover:text-primary"
              >
                {tFooter("nationalTours")}
              </Link>
              <Link
                href="/paquetes?tipo=internacional"
                transitionTypes={["nav-forward"]}
                className="text-muted transition-colors hover:text-primary"
              >
                {tFooter("internationalTours")}
              </Link>
              <Link
                href="/destinos"
                transitionTypes={["nav-forward"]}
                className="text-muted transition-colors hover:text-primary"
              >
                {tNav("destinations")}
              </Link>
              <Link
                href="/guias"
                transitionTypes={["nav-forward"]}
                className="text-muted transition-colors hover:text-primary"
              >
                {tNav("guides")}
              </Link>
              <Link
                href="/nosotros"
                transitionTypes={["nav-forward"]}
                className="text-muted transition-colors hover:text-primary"
              >
                {tNav("about")}
              </Link>
            </nav>
          </div>

          {/* Account & Legal */}
          <div className="space-y-3">
            <h2 className="font-display text-sm font-semibold text-fg">
              {tFooter("accountTitle")}
            </h2>
            <nav aria-label="Footer account and legal" className="flex flex-col gap-2.5 text-sm">
              <Link
                href="/mi-cuenta/perfil"
                className="text-muted transition-colors hover:text-primary"
              >
                {tNav("myAccount")}
              </Link>
              <Link href="/auth/login" className="text-muted transition-colors hover:text-primary">
                {tNav("login")}
              </Link>
              <Link
                href="/nosotros#contacto"
                transitionTypes={["nav-forward"]}
                className="text-muted transition-colors hover:text-primary"
              >
                {tFooter("contactLink")}
              </Link>
              <Link
                href="/legal/privacidad"
                className="text-muted transition-colors hover:text-primary"
              >
                {tFooter("privacyLink")}
              </Link>
              <Link
                href="/legal/terminos"
                className="text-muted transition-colors hover:text-primary"
              >
                {tFooter("termsLink")}
              </Link>
            </nav>
          </div>
        </div>

        <div className="mt-12 space-y-3 border-t border-border pt-6 text-xs text-muted">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p>
              &copy; {new Date().getFullYear()} {AGENCY_NAME}. {tFooter("rights")}
            </p>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>Bello, Antioquia, Colombia</span>
              <span className="font-mono">{AGENCY_RNT}</span>
            </p>
          </div>
          <p className="max-w-4xl leading-relaxed opacity-85">{tFooter("escnnaNotice")}</p>
        </div>
      </div>
    </footer>
  );
}
