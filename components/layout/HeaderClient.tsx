"use client";

import { Suspense, useEffect, useState } from "react";
import { Link, usePathname } from "@/lib/i18n/navigation";
import { Logo } from "@/components/shared/Logo";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { UserMenu } from "@/components/layout/UserMenu";
import { IconWhatsApp } from "@/components/shared/Icons";

type HeaderClientProps = {
  labels: {
    home: string;
    packages: string;
    destinations: string;
    guides: string;
    about: string;
    contact: string;
    toggleMenu: string;
    whatsappCta: string;
  };
  whatsappHref: string | null;
};

export function HeaderClient({ labels, whatsappHref }: HeaderClientProps) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  const isHidden =
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/auth" ||
    pathname.startsWith("/auth/");

  const hasDarkHero =
    pathname === "/" ||
    pathname === "/paquetes" ||
    pathname === "/destinos" ||
    pathname.startsWith("/destinos/") ||
    pathname === "/guias" ||
    pathname === "/nosotros";

  useEffect(() => {
    if (!hasDarkHero) return;
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    const initId = window.requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(initId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [hasDarkHero, pathname]);

  if (isHidden) return null;

  const isOverHero = hasDarkHero && !scrolled;

  const currentTabIndex =
    pathname === "/"
      ? 0
      : pathname === "/paquetes" || pathname.startsWith("/paquetes/")
        ? 1
        : pathname === "/destinos" || pathname.startsWith("/destinos/")
          ? 2
          : pathname === "/guias" || pathname.startsWith("/guias/")
            ? 3
            : pathname === "/nosotros"
              ? 4
              : 0;

  const navLinks = [
    { href: "/", label: labels.home, isActive: pathname === "/" },
    {
      href: "/paquetes",
      label: labels.packages,
      isActive: pathname === "/paquetes" || pathname.startsWith("/paquetes/"),
    },
    {
      href: "/destinos",
      label: labels.destinations,
      isActive: pathname === "/destinos" || pathname.startsWith("/destinos/"),
    },
    {
      href: "/guias",
      label: labels.guides,
      isActive: pathname === "/guias" || pathname.startsWith("/guias/"),
    },
    {
      href: "/nosotros",
      label: labels.about,
      isActive: pathname === "/nosotros",
    },
  ];

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
        isOverHero
          ? "border-b border-white/[0.04] bg-gradient-to-b from-black/28 via-black/10 to-transparent text-white"
          : "border-b border-border/80 bg-bg/85 text-fg shadow-xs backdrop-blur-xl"
      }`}
      style={{ viewTransitionName: "site-header" }}
    >
      <div className="container-page flex h-16 items-center justify-between gap-4 sm:h-[76px]">
        <Logo
          variant={isOverHero ? "light" : "default"}
          transitionTypes={[currentTabIndex > 0 ? "nav-back" : "nav-forward"]}
        />

        {/* Desktop navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {navLinks.map((link, idx) => (
            <Link
              key={link.href}
              href={link.href}
              transitionTypes={[idx < currentTabIndex ? "nav-back" : "nav-forward"]}
              aria-current={link.isActive ? "page" : undefined}
              className={`relative rounded-full px-4 py-2 text-sm font-medium transition-colors duration-150 ${
                isOverHero
                  ? link.isActive
                    ? "bg-white/18 font-semibold text-white backdrop-blur-sm"
                    : "text-white/85 hover:bg-white/12 hover:text-white"
                  : link.isActive
                    ? "bg-primary-subtle font-semibold text-primary"
                    : "text-fg/80 hover:bg-surface-subtle hover:text-fg"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right utility cluster */}
        <div
          className={`hidden items-center gap-2.5 md:flex ${
            isOverHero
              ? "rounded-full border border-white/15 bg-black/25 px-2.5 py-1 backdrop-blur-md"
              : ""
          }`}
        >
          <UserMenu inverted={isOverHero} />
          <Suspense fallback={<div className="h-8 w-16 rounded-full bg-surface-subtle" />}>
            <LocaleSwitcher />
          </Suspense>
          <ThemeToggle />
          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className={`hidden items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors duration-150 lg:inline-flex ${
                isOverHero
                  ? "bg-white text-[#071619] hover:bg-white/90"
                  : "bg-primary text-primary-foreground hover:bg-primary-deep"
              }`}
            >
              <IconWhatsApp className="h-4 w-4 shrink-0" />
              <span>{labels.contact}</span>
            </a>
          )}
        </div>

        {/* Mobile menu trigger */}
        <MobileMenu
          links={navLinks}
          labels={{
            toggleMenu: labels.toggleMenu,
            whatsappCta: labels.whatsappCta,
          }}
          whatsappHref={whatsappHref}
          userMenu={<UserMenu align="left" />}
          inverted={isOverHero}
        />
      </div>
    </header>
  );
}
