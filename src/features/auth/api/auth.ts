"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { apiFetch } from "@/shared/api/client";
import { isApiError } from "@/shared/api/errors";
import type {
  AppUser,
  AuthResponse,
  CompanyMembership,
} from "@/shared/api/types";
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
} from "@/shared/auth/session";
import { ActionError, actionClient } from "@/shared/lib/safe-action";
import { passwordMeetsPolicy } from "@/shared/lib/password";

async function authSchemas() {
  const t = await getTranslations("Auth");
  return {
    register: z.object({
      email: z.email(t("emailInvalid")),
      password: z
        .string()
        .min(8, t("passwordTooShort"))
        .max(128)
        .refine(passwordMeetsPolicy, t("passwordWeak")),
      firstName: z.string().trim().max(100).optional().or(z.literal("")),
      lastName: z.string().trim().max(100).optional().or(z.literal("")),
      turnstileToken: z.string().trim().optional(),
    }),
    login: z.object({
      email: z.email(t("emailInvalid")),
      password: z.string().min(1, t("passwordRequired")).max(128),
      turnstileToken: z.string().trim().optional(),
    }),
  };
}

async function mapAuthApiError(error: unknown): Promise<never> {
  const t = await getTranslations("Auth");
  if (isApiError(error)) {
    const code = error.problem.code;
    if (code === "duplicate_email") throw new ActionError(t("emailTaken"));
    if (code === "unauthorized" || error.status === 401)
      throw new ActionError(t("invalidCredentials"));
    throw new ActionError(error.message || t("authFailed"));
  }
  throw error;
}

async function persistSession(data: AuthResponse) {
  await setAccessToken(data.accessToken, data.expiresAt);
  return data.user;
}

export const registerAction = actionClient
  .inputSchema(async () => (await authSchemas()).register)
  .action(async ({ parsedInput }) => {
    try {
      const data = await apiFetch<AuthResponse>("/api/auth/register", {
        method: "POST",
        skipAuth: true,
        body: {
          email: parsedInput.email,
          password: parsedInput.password,
          firstName: parsedInput.firstName || null,
          lastName: parsedInput.lastName || null,
          turnstileToken: parsedInput.turnstileToken || null,
        },
        cache: "no-store",
      });
      const user = await persistSession(data);
      revalidateTag("auth-user", "max");
      revalidatePath("/", "layout");
      return user;
    } catch (error) {
      await mapAuthApiError(error);
    }
  });

export const loginAction = actionClient
  .inputSchema(async () => (await authSchemas()).login)
  .action(async ({ parsedInput }) => {
    try {
      const data = await apiFetch<AuthResponse>("/api/auth/login", {
        method: "POST",
        skipAuth: true,
        body: {
          email: parsedInput.email,
          password: parsedInput.password,
          turnstileToken: parsedInput.turnstileToken || null,
        },
        cache: "no-store",
      });
      const user = await persistSession(data);
      revalidateTag("auth-user", "max");
      revalidatePath("/", "layout");
      return user;
    } catch (error) {
      await mapAuthApiError(error);
    }
  });

export async function logoutAction(): Promise<void> {
  await clearAccessToken();
  revalidateTag("auth-user", "max");
  revalidatePath("/", "layout");
}

function revalidateTenantCaches() {
  revalidateTag("auth-user", "max");
  revalidateTag("company", "max");
  revalidateTag("invoices", "max");
  revalidateTag("customers", "max");
  revalidateTag("reports", "max");
  revalidateTag("recurring", "max");
  revalidateTag("notes", "max");
  revalidateTag("services", "max");
  revalidateTag("audit-logs", "max");
  revalidateTag("reminders", "max");
  revalidateTag("notifications", "max");
  revalidatePath("/", "layout");
}

/** Per-request dedupe + short HTTP cache — layout used to hit /me on every nav. */
export const getCurrentUser = cache(async (): Promise<AppUser | null> => {
  const token = await getAccessToken();
  if (!token) return null;

  try {
    return await apiFetch<AppUser>("/api/auth/me", {
      next: { tags: ["auth-user"], revalidate: 60 },
    });
  } catch (error) {
    // Cookie writes are illegal during a Server Component render. A rejected
    // session is dropped in the sign-out route handler instead.
    if (isApiError(error) && (error.status === 401 || error.status === 403)) {
      const locale = await getLocale().catch(() => "sk");
      redirect(`/api/auth/sign-out?locale=${encodeURIComponent(locale)}`);
    }
    throw error;
  }
});

export const listCompanies = cache(async (): Promise<CompanyMembership[]> => {
  const token = await getAccessToken();
  if (!token) return [];

  try {
    return await apiFetch<CompanyMembership[]>("/api/auth/companies", {
      next: { tags: ["auth-user", "company"], revalidate: 60 },
    });
  } catch {
    return [];
  }
});

export const switchCompanyAction = actionClient
  .inputSchema(
    z.object({
      companyId: z.string().uuid(),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      const data = await apiFetch<AuthResponse>("/api/auth/switch-company", {
        method: "POST",
        body: { companyId: parsedInput.companyId },
        cache: "no-store",
      });
      await persistSession(data);
      revalidateTenantCaches();
      return {
        activeCompanyId: data.activeCompanyId ?? parsedInput.companyId,
        user: data.user,
      };
    } catch (error) {
      await mapAuthApiError(error);
    }
  });
