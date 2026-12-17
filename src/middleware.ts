import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, isLocale } from "@/lib/i18n";

/**
 * Every public page lives under a locale prefix. The bare domain (and any
 * URL without a locale prefix) always opens in the default edition —
 * English — first. Readers reach the other editions only through their
 * explicit slug URLs: /ne/… for Nepali and /de/… for German.
 */
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const segments = pathname.split("/");
  if (isLocale(segments[1])) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = `/${defaultLocale}${pathname === "/" ? "" : pathname}`;
  url.search = search;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|uploads|favicon.ico|robots.txt|sitemap.xml|.*\\..*).*)"],
};
