import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { routing } from "./i18n/routing";

const handleI18nRouting = createMiddleware(routing);
const localeSet = new Set<string>(routing.locales);

function getLocaleFromPath(pathname: string): string {
  const [first] = pathname.split("/").filter(Boolean);
  return localeSet.has(first) ? first : routing.defaultLocale;
}

function stripLocale(pathname: string): string[] {
  const segments = pathname.split("/").filter(Boolean);
  if (localeSet.has(segments[0])) segments.shift();
  return segments;
}

function isAdminRoute(pathname: string): boolean {
  return stripLocale(pathname)[0] === "admin";
}

function isAdminLoginPage(pathname: string): boolean {
  const segments = stripLocale(pathname);
  return segments[0] === "admin" && segments[1] === "login";
}

// Next.js 16 renamed the `middleware.ts` file convention to `proxy.ts`
// (export must be named `proxy`, not `middleware`).
export async function proxy(req: NextRequest) {
  const response = handleI18nRouting(req);

  const rewriteUrl = response.headers.get("x-middleware-rewrite");
  const pathname = rewriteUrl ? new URL(rewriteUrl).pathname : req.nextUrl.pathname;

  if (!isAdminRoute(pathname)) {
    return response;
  }

  const locale = getLocaleFromPath(pathname);
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  // Staff and customers share one NextAuth instance/cookie (see CLAUDE.md, Authentication) —
  // a customer token must never pass this gate, so check the principal, not just presence.
  const isStaff = token?.principal === "staff";
  const onLoginPage = isAdminLoginPage(pathname);

  if (!isStaff && !onLoginPage) {
    return NextResponse.redirect(new URL(`/${locale}/admin/login`, req.url));
  }

  if (isStaff && onLoginPage) {
    return NextResponse.redirect(new URL(`/${locale}/admin/dashboard`, req.url));
  }

  return response;
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
