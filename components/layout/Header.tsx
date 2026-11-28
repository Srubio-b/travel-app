import { getTranslations } from "next-intl/server";
import { UserMenu } from "@/components/layout/UserMenu";
import { HeaderClient } from "@/components/layout/HeaderClient";
import { buildWhatsAppUrl, WHATSAPP_NUMBER } from "@/lib/config/site";

export async function Header({ transparent = false }: { transparent?: boolean }) {
  const [tNav, tCommon] = await Promise.all([getTranslations("nav"), getTranslations("common")]);

  const whatsappHref = WHATSAPP_NUMBER ? buildWhatsAppUrl(tCommon("whatsappDefaultMessage")) : null;

  return (
    <HeaderClient
      transparent={transparent}
      labels={{
        home: tNav("home"),
        packages: tNav("packages"),
        destinations: tNav("destinations"),
        guides: tNav("guides"),
        contact: tNav("contact"),
        toggleMenu: tNav("toggleMenu"),
        whatsappCta: tCommon("whatsappCta"),
      }}
      whatsappHref={whatsappHref}
      userMenu={<UserMenu />}
    />
  );
}
