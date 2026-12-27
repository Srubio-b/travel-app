"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Link, usePathname } from "@/lib/i18n/navigation";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import { Logo } from "@/components/shared/Logo";
import { IconMenu, IconWhatsApp, IconX } from "@/components/shared/Icons";

type NavLinkItem = {
  href: string;
  label: string;
  isActive: boolean;
};

type MobileMenuProps = {
  links: NavLinkItem[];
  labels: {
    toggleMenu: string;
    whatsappCta: string;
  };
  whatsappHref: string | null;
  userMenu?: ReactNode;
  inverted?: boolean;
};

const emptySubscribe = () => () => {};

export function MobileMenu({
  links,
  labels,
  whatsappHref,
  userMenu,
  inverted = false,
}: MobileMenuProps) {
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const pathname = usePathname();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const open = openForPath === pathname;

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

  const close = useCallback(() => {
    setOpenForPath(null);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);
  const toggle = useCallback(
    () => setOpenForPath((current) => (current === pathname ? null : pathname)),
    [pathname],
  );

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.requestAnimationFrame(() => closeRef.current?.focus());
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, close]);

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-label={labels.toggleMenu}
        aria-expanded={open}
        className={`inline-flex h-11 w-11 items-center justify-center rounded-full border transition-colors md:hidden ${
          inverted
            ? "border-white/25 bg-black/30 text-white backdrop-blur-md hover:border-white/50"
            : "border-border bg-surface text-fg hover:border-primary/50 hover:text-primary"
        }`}
      >
        {open ? <IconX className="h-5 w-5" /> : <IconMenu className="h-5 w-5" />}
      </button>

      {isMounted &&
        open &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex animate-[fade-in_180ms_ease-out] justify-end bg-black/50 backdrop-blur-xs md:hidden"
            onClick={close}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={labels.toggleMenu}
              className="flex h-full w-full max-w-sm animate-[slide-in-right_240ms_cubic-bezier(0.22,1,0.36,1)] flex-col justify-between border-l border-border bg-surface p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div>
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <Logo compact />
                  <button
                    ref={closeRef}
                    type="button"
                    onClick={close}
                    aria-label={labels.toggleMenu}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-bg text-fg transition-colors hover:border-primary/50 hover:text-primary"
                  >
                    <IconX className="h-5 w-5" />
                  </button>
                </div>

                <nav className="mt-6 flex flex-col gap-2" aria-label="Mobile navigation">
                  {links.map((link, idx) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      transitionTypes={[idx < currentTabIndex ? "nav-back" : "nav-forward"]}
                      onClick={close}
                      aria-current={link.isActive ? "page" : undefined}
                      className={`flex min-h-[48px] items-center rounded-xl px-4 text-base font-semibold transition-colors ${
                        link.isActive
                          ? "bg-primary-subtle text-primary"
                          : "text-fg hover:bg-surface-subtle"
                      }`}
                    >
                      {link.label}
                    </Link>
                  ))}
                </nav>

                {userMenu && (
                  <div className="mt-6 border-t border-border pt-6">
                    <div className="flex flex-col items-start gap-3">{userMenu}</div>
                  </div>
                )}
              </div>

              <div className="space-y-4 border-t border-border pt-6">
                {whatsappHref && (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={close}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-deep"
                  >
                    <IconWhatsApp className="h-4 w-4 shrink-0" />
                    <span>{labels.whatsappCta}</span>
                  </a>
                )}

                <div className="flex items-center justify-between pt-1">
                  <Suspense fallback={null}>
                    <LocaleSwitcher />
                  </Suspense>
                  <ThemeToggle />
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
