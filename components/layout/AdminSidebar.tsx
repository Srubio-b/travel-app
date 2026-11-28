import { getTranslations } from "next-intl/server";
import { SidebarToggle } from "./SidebarToggle";
import { AdminSidebarNav } from "./AdminSidebarNav";

type Props = {
  locale: string;
};

export async function AdminSidebar({ locale }: Props) {
  const t = await getTranslations("admin.sidebar");
  void locale;

  const links = [
    { href: "/admin/destinos", label: t("destinations") },
    { href: "/admin/paquetes", label: t("packages") },
    { href: "/admin/reservas", label: t("bookings") },
    { href: "/admin/guias", label: t("guides") },
    { href: "/admin/proveedores", label: t("providers") },
    { href: "/admin/viajes", label: t("trips") },
    { href: "/admin/analitica", label: t("analytics") },
  ] as const;

  return (
    <SidebarToggle>
      <aside className="w-full border-b border-border md:w-56 md:border-b-0 md:border-r">
        <AdminSidebarNav links={links} />
      </aside>
    </SidebarToggle>
  );
}
