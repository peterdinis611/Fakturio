"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { cache } from "react";
import { z } from "zod";
import { apiFetch } from "@/shared/api/client";
import { isApiError } from "@/shared/api/errors";
import type {
  AuthResponse,
  CompanyInvite,
  CompanyInvitePreview,
} from "@/shared/api/types";
import { setAccessToken } from "@/shared/auth/session";
import { ActionError, actionClient } from "@/shared/lib/safe-action";

export const listCompanyInvites = cache(
  async (): Promise<CompanyInvite[]> => {
    try {
      return await apiFetch<CompanyInvite[]>("/api/company/invites", {
        next: { tags: ["company-invites"], revalidate: 30 },
      });
    } catch {
      return [];
    }
  },
);

export const getInvitePreview = cache(
  async (token: string): Promise<CompanyInvitePreview | null> => {
    try {
      return await apiFetch<CompanyInvitePreview>(
        `/api/invites/${encodeURIComponent(token)}`,
        { skipAuth: true, cache: "no-store" },
      );
    } catch {
      return null;
    }
  },
);

export const createCompanyInviteAction = actionClient
  .inputSchema(
    z.object({
      email: z.email(),
      role: z.enum(["Admin", "Member"]).default("Member"),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      const data = await apiFetch<CompanyInvite>("/api/company/invites", {
        method: "POST",
        body: {
          email: parsedInput.email.trim(),
          role: parsedInput.role,
        },
      });
      revalidateTag("company-invites", "max");
      revalidatePath("/settings/company");
      return data;
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message);
      throw error;
    }
  });

export const revokeCompanyInviteAction = actionClient
  .inputSchema(z.object({ id: z.string().uuid() }))
  .action(async ({ parsedInput }) => {
    try {
      await apiFetch<void>(`/api/company/invites/${parsedInput.id}`, {
        method: "DELETE",
      });
      revalidateTag("company-invites", "max");
      revalidatePath("/settings/company");
      return { ok: true as const };
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message);
      throw error;
    }
  });

export const acceptInviteAction = actionClient
  .inputSchema(
    z.object({
      token: z.string().min(1),
      password: z.string().max(128).optional(),
      firstName: z.string().trim().max(100).optional(),
      lastName: z.string().trim().max(100).optional(),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      const data = await apiFetch<AuthResponse>(
        `/api/invites/${encodeURIComponent(parsedInput.token)}/accept`,
        {
          method: "POST",
          body: {
            token: parsedInput.token,
            password: parsedInput.password?.trim() || null,
            firstName: parsedInput.firstName?.trim() || null,
            lastName: parsedInput.lastName?.trim() || null,
          },
          cache: "no-store",
        },
      );
      await setAccessToken(data.accessToken, data.expiresAt);
      revalidateTag("auth-user", "max");
      revalidateTag("company", "max");
      revalidateTag("company-invites", "max");
      revalidatePath("/", "layout");
      return data.user;
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message);
      throw error;
    }
  });
