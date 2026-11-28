"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import type { AuthResult } from "@/lib/auth/errors";
import { mapAuthError } from "@/lib/auth/errors";
import { mapSupabaseError } from "@/lib/supabase/errors";
import { validateImageMagicBytes } from "@/lib/supabase/storage";
import { logQueryError } from "@/lib/logger";
import { SITE_URL } from "@/lib/config/site";
import {
  forgotPasswordSchema,
  loginSchema,
  profileUpdateSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validation/schemas";
import type { Database } from "@/lib/supabase/database.types";

/* ──────────────────────────────────────────────
 * Helpers
 * ────────────────────────────────────────────── */

async function getLocale(): Promise<string> {
  const cookieStore = await cookies();
  return cookieStore.get("NEXT_LOCALE")?.value ?? "es";
}

function isSafeInternalRedirect(target: string | null): target is string {
  return Boolean(
    target && target.startsWith("/") && !target.startsWith("//") && !target.includes("\\"),
  );
}

/* ──────────────────────────────────────────────
 * Login
 * ────────────────────────────────────────────── */

export async function login(_prev: AuthResult | null, formData: FormData): Promise<AuthResult> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      success: false,
      error: issue?.message ?? "Email y contraseña son requeridos.",
      field: issue?.path[0]?.toString(),
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return {
      success: false,
      error: mapAuthError(error),
      field: error.message.toLowerCase().includes("email") ? "email" : "password",
    };
  }

  revalidatePath("/", "layout");

  const redirectTo = formData.get("redirect") as string | null;
  if (isSafeInternalRedirect(redirectTo)) {
    redirect(redirectTo);
  }

  const locale = await getLocale();
  redirect(`/${locale}`);
}

/* ──────────────────────────────────────────────
 * Register
 * ────────────────────────────────────────────── */

export async function register(_prev: AuthResult | null, formData: FormData): Promise<AuthResult> {
  const parsed = registerSchema.safeParse({
    full_name: formData.get("full_name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      success: false,
      error: issue?.message ?? "Datos de registro inválidos.",
      field: issue?.path[0]?.toString(),
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.full_name,
      },
    },
  });

  if (error) {
    return {
      success: false,
      error: mapAuthError(error),
      field: error.message.toLowerCase().includes("email") ? "email" : "password",
    };
  }

  revalidatePath("/", "layout");

  if (!data.session) {
    return {
      success: true,
      data: { message: "Revisa tu correo electrónico para confirmar la cuenta." },
    };
  }

  const locale = await getLocale();
  redirect(`/${locale}`);
}

/* ──────────────────────────────────────────────
 * Forgot / Reset Password
 * ────────────────────────────────────────────── */

export async function requestPasswordReset(
  _prev: AuthResult | null,
  formData: FormData,
): Promise<AuthResult> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Email inválido.",
      field: "email",
    };
  }

  const supabase = await createClient();
  const locale = await getLocale();

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${SITE_URL}/${locale}/auth/reset-password`,
  });

  if (error) {
    logQueryError("requestPasswordReset", error);
  }

  // Always return neutral success so account existence cannot be enumerated.
  return {
    success: true,
    data: {
      message: "Si el correo está registrado, recibirás un enlace de recuperación.",
    },
  };
}

export async function resetPassword(
  _prev: AuthResult | null,
  formData: FormData,
): Promise<AuthResult> {
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirm_password: formData.get("confirm_password"),
  });

  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      success: false,
      error: issue?.message ?? "Contraseña inválida.",
      field: issue?.path[0]?.toString(),
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      error: "El enlace de recuperación expiró o no es válido. Solicita uno nuevo.",
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return {
      success: false,
      error: mapAuthError(error),
    };
  }

  revalidatePath("/", "layout");
  return { success: true };
}

/* ──────────────────────────────────────────────
 * Logout
 * ────────────────────────────────────────────── */

export async function logout(): Promise<AuthResult> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    return { success: false, error: mapAuthError(error) };
  }

  revalidatePath("/", "layout");

  const locale = await getLocale();
  redirect(`/${locale}`);
}

/* ──────────────────────────────────────────────
 * Update Profile
 * ────────────────────────────────────────────── */

export async function updateProfile(
  _prev: AuthResult | null,
  formData: FormData,
): Promise<AuthResult> {
  const supabase = await createClient();
  const locale = await getLocale();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Debes iniciar sesión." };
  }

  const parsed = profileUpdateSchema.safeParse({
    full_name: formData.get("full_name"),
    phone: formData.get("phone") ?? "",
  });

  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      success: false,
      error: issue?.message ?? "Datos inválidos.",
      field: issue?.path[0]?.toString(),
    };
  }

  const updates: Database["public"]["Tables"]["profiles"]["Update"] = {
    full_name: parsed.data.full_name,
    phone: parsed.data.phone,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase.from("profiles").update(updates).eq("id", user.id);

  if (error) {
    return { success: false, error: mapSupabaseError(error, locale) };
  }

  revalidatePath("/", "layout");
  return { success: true };
}

/* ──────────────────────────────────────────────
 * Upload Avatar
 * ────────────────────────────────────────────── */

export async function uploadAvatar(
  _prev: AuthResult | null,
  formData: FormData,
): Promise<AuthResult> {
  const supabase = await createClient();
  const locale = await getLocale();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Debes iniciar sesión." };
  }

  const file = formData.get("avatar") as File | null;
  if (!file || file.size === 0) {
    return { success: false, error: "Selecciona una imagen." };
  }

  if (file.size > 2 * 1024 * 1024) {
    return { success: false, error: "La imagen es muy grande. Máximo 2 MB." };
  }

  const detectedExt = await validateImageMagicBytes(file);
  if (!detectedExt) {
    return {
      success: false,
      error: "Formato no soportado. Usa PNG, JPEG, WebP o GIF.",
    };
  }

  const { data: currentProfile } = await supabase
    .from("profiles")
    .select("avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  if (currentProfile?.avatar_url) {
    const parts = currentProfile.avatar_url.split("/avatars/");
    if (parts.length > 1) {
      const oldPath = parts[1];
      await supabase.storage.from("avatars").remove([oldPath]);
    }
  }

  const fileName = `${user.id}/${crypto.randomUUID()}.${detectedExt}`;

  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(fileName, file, { upsert: true });

  if (uploadError) {
    return { success: false, error: mapSupabaseError(uploadError, locale) };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("avatars").getPublicUrl(fileName);

  const { error: updateError } = await supabase
    .from("profiles")
    .update({ avatar_url: publicUrl })
    .eq("id", user.id);

  if (updateError) {
    return { success: false, error: mapSupabaseError(updateError, locale) };
  }

  revalidatePath("/", "layout");
  return { success: true };
}
