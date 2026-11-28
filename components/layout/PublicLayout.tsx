import type { ReactNode } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppButton } from "@/components/shared/WhatsAppButton";
import { SkipLink } from "@/components/shared/SkipLink";
import { PageTransition } from "@/components/transitions/PageTransition";

type PublicLayoutProps = {
  children: ReactNode;
  hideFloatingWhatsApp?: boolean;
  transparentHeader?: boolean;
  transitionKey?: string;
};

export async function PublicLayout({
  children,
  hideFloatingWhatsApp = false,
  transparentHeader = false,
  transitionKey,
}: PublicLayoutProps) {
  return (
    <PageTransition transitionKey={transitionKey}>
      <div className="flex min-h-full flex-1 flex-col">
        <SkipLink />
        <Header transparent={transparentHeader} />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <Footer />
        {!hideFloatingWhatsApp && (
          <div style={{ viewTransitionName: "floating-whatsapp" }}>
            <WhatsAppButton floating />
          </div>
        )}
      </div>
    </PageTransition>
  );
}
