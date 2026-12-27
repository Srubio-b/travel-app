"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { usePathname } from "@/lib/i18n/navigation";
import { UserMenuClient } from "./UserMenuClient";

type UserMenuState = {
  fullName: string | null;
  role: string | null;
  avatarUrl: string | null;
};

/**
 * Client-side user session menu so Header does not call `cookies()`,
 * keeping all public catalog pages statically cacheable via ISR.
 */
export function UserMenu({
  inverted = false,
  align = "right",
}: {
  inverted?: boolean;
  align?: "left" | "right";
}) {
  const pathname = usePathname();
  const [state, setState] = useState<UserMenuState>({
    fullName: null,
    role: null,
    avatarUrl: null,
  });

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    async function loadUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (cancelled) return;

      if (!user) {
        setState({ fullName: null, role: null, avatarUrl: null });
        return;
      }

      const [{ data: roleRow }, { data: profile }] = await Promise.all([
        supabase
          .from("user_roles")
          .select("role_id, roles!inner(name)")
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase.from("profiles").select("full_name, avatar_url").eq("id", user.id).maybeSingle(),
      ]);

      if (cancelled) return;

      const roleName = (roleRow?.roles as { name?: string } | undefined)?.name ?? "cliente";
      const fallbackName =
        typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : null;

      setState({
        fullName: profile?.full_name || fallbackName,
        role: roleName,
        avatarUrl: profile?.avatar_url ?? null,
      });
    }

    loadUser();

    const onProfileUpdated = () => {
      loadUser();
    };
    window.addEventListener("la-auth-profile-updated", onProfileUpdated);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      loadUser();
    });

    return () => {
      cancelled = true;
      window.removeEventListener("la-auth-profile-updated", onProfileUpdated);
      subscription.unsubscribe();
    };
  }, [pathname]);

  return (
    <UserMenuClient
      fullName={state.fullName}
      role={state.role}
      avatarUrl={state.avatarUrl}
      inverted={inverted}
      align={align}
      onSignedOut={() => setState({ fullName: null, role: null, avatarUrl: null })}
    />
  );
}
