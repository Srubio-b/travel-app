import createI18nMiddleware from "next-intl/middleware";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "@/lib/i18n/routing";
import { isSafeInternalRedirect } from "@/lib/auth/errors";
import type { Database } from "@/lib/supabase/database.types";
import type { SupabaseClient } from "@supabase/supabase-js";

const i18nMiddleware = createI18nMiddleware(routing);

async function getUserRoleName(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<string | null> {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role_id, roles!inner(name)")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) return null;

  return (data?.roles as { name: string } | undefined)?.name ?? null;
}

function getLocaleFromPath(pathname: string): string {
  const firstSegment = pathname.split("/")[1] ?? "";
  return (routing.locales as readonly string[]).includes(firstSegment)
    ? firstSegment
    : routing.defaultLocale;
}

export async function proxy(request: NextRequest) {
  // ---------------------------------------------------------------
  // Step 1: i18n — let next-intl handle locale detection & redirects
  // ---------------------------------------------------------------
  const i18nResponse = i18nMiddleware(request);

  if (
    i18nResponse.headers.has("location") ||
    (i18nResponse.status >= 300 && i18nResponse.status < 400)
  ) {
    return i18nResponse;
  }

  // ---------------------------------------------------------------
  // Step 2: Auth — refresh Supabase SSR cookies & protect routes
  // ---------------------------------------------------------------
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            i18nResponse.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const locale = getLocaleFromPath(path);

  const redirectWithCookies = (target: URL) => {
    const redirectResponse = NextResponse.redirect(target);
    i18nResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  };

  const requestedPath = `${path}${request.nextUrl.search}`;

  // Protected: /[locale]/admin/* → must be authenticated and have admin role
  if (path === `/${locale}/admin` || path.startsWith(`/${locale}/admin/`)) {
    if (!user) {
      const loginUrl = new URL(`/${locale}/auth/login`, request.url);
      loginUrl.searchParams.set("redirect", requestedPath);
      return redirectWithCookies(loginUrl);
    }

    const role = await getUserRoleName(supabase, user.id);
    if (role !== "admin") {
      return redirectWithCookies(new URL(`/${locale}`, request.url));
    }
  }

  // Protected: /[locale]/mi-cuenta/* → must be authenticated
  if (path === `/${locale}/mi-cuenta` || path.startsWith(`/${locale}/mi-cuenta/`)) {
    if (!user) {
      const loginUrl = new URL(`/${locale}/auth/login`, request.url);
      loginUrl.searchParams.set("redirect", requestedPath);
      return redirectWithCookies(loginUrl);
    }
  }

  // Redirect authenticated users away from login / register (never block reset-password)
  if (
    path === `/${locale}/auth/login` ||
    path.startsWith(`/${locale}/auth/login/`) ||
    path === `/${locale}/auth/register` ||
    path.startsWith(`/${locale}/auth/register/`)
  ) {
    if (user) {
      const redirectParam = request.nextUrl.searchParams.get("redirect");
      const target = isSafeInternalRedirect(redirectParam) ? redirectParam : `/${locale}`;
      return redirectWithCookies(new URL(target, request.url));
    }
  }

  return i18nResponse;
}

export const config = {
  matcher: ["/((?!api|trpc|_next|_vercel|icon$|apple-icon$|.*\\..*).*)"],
};
