import { getTranslations } from "next-intl/server";
import { HeaderClient } from "@/components/layout/HeaderClient";
import { buildWhatsAppUrl, WHATSAPP_NUMBER } from "@/lib/config/site";

export async function Header() {
  const [tNav, tCommon] = await Promise.all([getTranslations("nav"), getTranslations("common")]);

  const whatsappHref = WHATSAPP_NUMBER ? buildWhatsAppUrl(tCommon("whatsappDefaultMessage")) : null;

  return (
    <HeaderClient
      labels={{
        home: tNav("home"),
        packages: tNav("packages"),
        destinations: tNav("destinations"),
        guides: tNav("guides"),
        about: tNav("about"),
        contact: tNav("contact"),
        toggleMenu: tNav("toggleMenu"),
        whatsappCta: tCommon("whatsappCta"),
      }}
      whatsappHref={whatsappHref}
    />
  );
}
