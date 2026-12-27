import { createServerClient } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { isSafeInternalRedirect } from "@/lib/auth/errors";
import { logQueryError } from "@/lib/logger";
import type { Database } from "@/lib/supabase/database.types";

const VALID_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "recovery",
  "invite",
  "magiclink",
  "email_change",
  "email",
]);

function resolveCallbackLocale(request: NextRequest, nextParam: string | null): "es" | "en" {
  if (nextParam && isSafeInternalRedirect(nextParam)) {
    const firstSegment = nextParam.split("/")[1];
    if (firstSegment === "es" || firstSegment === "en") {
      return firstSegment;
    }
  }
  const cookieLocale = request.cookies.get("NEXT_LOCALE")?.value;
  if (cookieLocale === "es" || cookieLocale === "en") {
    return cookieLocale;
  }
  return "es";
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = searchParams.get("next");
  const errorParam = searchParams.get("error");

  const locale = resolveCallbackLocale(request, next);
  const safeNext = isSafeInternalRedirect(next) ? next : `/${locale}/mi-cuenta/perfil`;
  const errorTarget = safeNext.includes("/auth/reset-password")
    ? `/${locale}/auth/forgot-password?error=link_expired`
    : `/${locale}/auth/login?error=auth_callback_error`;

  const hasValidOtp = Boolean(tokenHash && type && VALID_OTP_TYPES.has(type as EmailOtpType));
  if (errorParam || (!code && !hasValidOtp)) {
    return NextResponse.redirect(new URL(errorTarget, origin));
  }

  const successResponse = NextResponse.redirect(new URL(safeNext, origin));

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value, options }) => {
            successResponse.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  if (code) {
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
    if (exchangeError) {
      logQueryError("authCallback:exchangeCode", exchangeError);
      return NextResponse.redirect(new URL(errorTarget, origin));
    }
    return successResponse;
  }

  if (tokenHash && type && VALID_OTP_TYPES.has(type as EmailOtpType)) {
    const { error: verifyError } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as EmailOtpType,
    });
    if (verifyError) {
      logQueryError("authCallback:verifyOtp", verifyError);
      return NextResponse.redirect(new URL(errorTarget, origin));
    }
    return successResponse;
  }

  return NextResponse.redirect(new URL(errorTarget, origin));
}
