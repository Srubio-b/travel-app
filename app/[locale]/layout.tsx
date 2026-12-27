import type { Metadata } from "next";
import { Bricolage_Grotesque, Instrument_Serif, Manrope } from "next/font/google";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/lib/i18n/routing";
import { ThemeProvider, themeAntiFlashScript } from "@/components/shared/ThemeProvider";
import { SmoothScrollProvider } from "@/components/shared/SmoothScrollProvider";
import { SkipLink } from "@/components/shared/SkipLink";
import { Header } from "@/components/layout/Header";
import { FloatingWhatsAppSlot } from "@/components/layout/FloatingWhatsAppSlot";
import { WhatsAppButton } from "@/components/shared/WhatsAppButton";
import { SchemaScript } from "@/components/shared/SchemaScript";
import {
  AGENCY_EMAIL,
  AGENCY_NAME,
  AGENCY_PHONE_DISPLAY,
  AGENCY_RNT,
  GOOGLE_REVIEWS_URL,
  SITE_URL,
  SOCIAL_URLS,
} from "@/lib/config/site";
import "../globals.css";

const manrope = Manrope({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  preload: true,
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: AGENCY_NAME,
    template: `%s | ${AGENCY_NAME}`,
  },
  description: "Planes turísticos nacionales e internacionales con atención personalizada.",
  alternates: {
    languages: {
      es: `${SITE_URL}/es`,
      en: `${SITE_URL}/en`,
    },
  },
};

const businessSchema = {
  "@context": "https://schema.org",
  "@type": ["TravelAgency", "LocalBusiness"],
  name: AGENCY_NAME,
  description:
    "Agencia de turismo en Colombia especializada en paquetes turísticos nacionales e internacionales con atención personalizada.",
  url: SITE_URL,
  logo: `${SITE_URL}/apple-icon`,
  identifier: AGENCY_RNT,
  telephone: AGENCY_PHONE_DISPLAY,
  email: AGENCY_EMAIL,
  address: {
    "@type": "PostalAddress",
    addressLocality: "Bello",
    addressRegion: "Antioquia",
    addressCountry: "CO",
  },
  contactPoint: {
    "@type": "ContactPoint",
    telephone: AGENCY_PHONE_DISPLAY,
    contactType: "customer service",
    availableLanguage: ["Spanish", "English"],
  },
  areaServed: "CO",
  priceRange: "$$",
  ...(GOOGLE_REVIEWS_URL ? { hasMap: GOOGLE_REVIEWS_URL } : {}),
  ...(SOCIAL_URLS.length > 0 ? { sameAs: SOCIAL_URLS } : {}),
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${manrope.variable} ${bricolage.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeAntiFlashScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <SchemaScript schema={businessSchema} />
        <NextIntlClientProvider>
          <ThemeProvider>
            <SmoothScrollProvider>
              <SkipLink />
              <Header />
              {children}
              <FloatingWhatsAppSlot>
                <WhatsAppButton floating />
              </FloatingWhatsAppSlot>
            </SmoothScrollProvider>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
