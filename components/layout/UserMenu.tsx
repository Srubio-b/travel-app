"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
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
export function UserMenu({ inverted = false }: { inverted?: boolean }) {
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

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      loadUser();
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <UserMenuClient
      fullName={state.fullName}
      role={state.role}
      avatarUrl={state.avatarUrl}
      inverted={inverted}
    />
  );
}
