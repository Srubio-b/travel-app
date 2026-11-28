import { getTranslations } from "next-intl/server";
import { IconWhatsApp } from "@/components/shared/Icons";
import { WhatsAppLink, type WhatsAppTrackingContext } from "@/components/shared/WhatsAppLink";
import { buildWhatsAppUrl, WHATSAPP_NUMBER } from "@/lib/config/site";

type WhatsAppButtonProps = {
  message?: string;
  floating?: boolean;
  variant?: "primary" | "outline" | "inverted" | "compact";
  fullWidth?: boolean;
  label?: string;
  className?: string;
  tracking?: WhatsAppTrackingContext;
};

/**
 * Renders a WhatsApp CTA link with the uniform brand icon and non-blocking click tracking.
 * Returns null when floating and WHATSAPP_NUMBER is empty.
 */
export async function WhatsAppButton({
  message,
  floating = false,
  variant = "primary",
  fullWidth = false,
  label,
  className = "",
  tracking,
}: WhatsAppButtonProps) {
  const number = WHATSAPP_NUMBER;
  const t = await getTranslations("common");
  const buttonLabel = label ?? t("whatsappCta");

  if (!number) {
    if (floating) return null;

    return (
      <span
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-border px-5 py-3 text-sm font-medium text-muted ${
          fullWidth ? "w-full" : ""
        } ${className}`}
      >
        <IconWhatsApp className="h-4 w-4 shrink-0" />
        <span>{t("contactUs")}</span>
      </span>
    );
  }

  const href = buildWhatsAppUrl(message ?? t("whatsappDefaultMessage"));
  const resolvedTracking: WhatsAppTrackingContext = tracking ?? {
    source: floating ? "floating" : "cta",
  };

  if (floating) {
    return (
      <WhatsAppLink
        href={href}
        ariaLabel={buttonLabel}
        tracking={resolvedTracking}
        className={`fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-deep ${className}`}
      >
        <IconWhatsApp className="h-5 w-5 shrink-0" />
        <span className="hidden sm:inline">{buttonLabel}</span>
      </WhatsAppLink>
    );
  }

  const variantClasses: Record<NonNullable<WhatsAppButtonProps["variant"]>, string> = {
    primary:
      "bg-primary text-primary-foreground hover:bg-primary-deep px-6 py-3.5 text-sm font-semibold rounded-xl",
    outline:
      "border border-primary text-primary hover:bg-primary hover:text-primary-foreground px-5 py-3 text-sm font-semibold rounded-xl",
    inverted:
      "bg-white text-[#081214] hover:bg-white/90 px-6 py-3.5 text-sm font-semibold rounded-xl shadow-sm",
    compact:
      "bg-primary text-primary-foreground hover:bg-primary-deep px-4 py-2.5 text-sm font-semibold rounded-xl",
  };

  return (
    <WhatsAppLink
      href={href}
      tracking={resolvedTracking}
      className={`inline-flex items-center justify-center gap-2 transition-colors duration-150 ${
        variantClasses[variant]
      } ${fullWidth ? "w-full" : ""} ${className}`}
    >
      <IconWhatsApp className="h-4 w-4 shrink-0" />
      <span>{buttonLabel}</span>
    </WhatsAppLink>
  );
}
