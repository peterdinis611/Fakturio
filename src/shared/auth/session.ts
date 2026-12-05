import { AsyncLocalStorage } from "node:async_hooks";
import { cookies } from "next/headers";
import { AUTH_COOKIE } from "@/shared/auth/constants";

export { AUTH_COOKIE };

const accessTokenStore = new AsyncLocalStorage<string | null>();

/** Run `fn` with a token already in hand, so a cached caller does not touch `cookies()`. */
export function withAccessToken<T>(
  token: string | null,
  fn: () => Promise<T>,
): Promise<T> {
  return accessTokenStore.run(token, fn);
}

export async function getAccessToken(): Promise<string | null> {
  const overridden = accessTokenStore.getStore();
  if (overridden !== undefined) return overridden;
  const jar = await cookies();
  return jar.get(AUTH_COOKIE)?.value ?? null;
}

export async function setAccessToken(
  token: string,
  expiresAt: string | Date,
): Promise<void> {
  const jar = await cookies();
  const expires =
    typeof expiresAt === "string" ? new Date(expiresAt) : expiresAt;

  jar.set(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function clearAccessToken(): Promise<void> {
  const jar = await cookies();
  jar.delete(AUTH_COOKIE);
}

export async function isAuthenticated(): Promise<boolean> {
  return Boolean(await getAccessToken());
}
