import type { ReactNode } from "react";
import { Footer } from "@/components/layout/Footer";
import { PageTransition } from "@/components/transitions/PageTransition";

type PublicLayoutProps = {
  children: ReactNode;
  hideFloatingWhatsApp?: boolean;
  transparentHeader?: boolean;
  transitionKey?: string;
};

export async function PublicLayout({
  children,
  hideFloatingWhatsApp: _hideFloatingWhatsApp = false,
  transparentHeader = false,
  transitionKey,
}: PublicLayoutProps) {
  void _hideFloatingWhatsApp;

  return (
    <PageTransition transitionKey={transitionKey}>
      <div className="flex min-h-full flex-1 flex-col">
        <main
          id="main-content"
          className={transparentHeader ? "flex-1" : "flex-1 pt-16 sm:pt-[76px]"}
        >
          {children}
        </main>
        <Footer />
      </div>
    </PageTransition>
  );
}
