import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { AUTH_COOKIE } from "@/shared/auth/constants";
import { routing, type AppLocale } from "@/i18n/routing";

function signInPath(locale: string) {
  const resolved = routing.locales.includes(locale as AppLocale)
    ? locale
    : routing.defaultLocale;
  return resolved === routing.defaultLocale ? "/sign-in" : `/${resolved}/sign-in`;
}

/** Drops the session cookie. Called when /me rejects a token during a page render. */
export async function GET(request: Request) {
  const jar = await cookies();
  jar.set(AUTH_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  const locale = new URL(request.url).searchParams.get("locale") ?? routing.defaultLocale;
  return NextResponse.redirect(new URL(signInPath(locale), request.url));
}
