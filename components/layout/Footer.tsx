import { getTranslations } from "next-intl/server";
import { Link } from "@/lib/i18n/navigation";
import { Logo } from "@/components/shared/Logo";
import { WhatsAppButton } from "@/components/shared/WhatsAppButton";
import { AGENCY_NAME, AGENCY_RNT } from "@/lib/config/site";

export async function Footer() {
  const [tFooter, tNav] = await Promise.all([getTranslations("footer"), getTranslations("nav")]);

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
            <p>Colombia · {AGENCY_RNT}</p>
          </div>
          <p className="max-w-4xl leading-relaxed opacity-85">{tFooter("escnnaNotice")}</p>
        </div>
      </div>
    </footer>
  );
}
