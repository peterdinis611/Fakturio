"use server";

import { cache } from "react";
import { apiFetch } from "@/shared/api/client";
import type {
  PublicInvoice,
  PublicLink,
  RevokeAllPublicLinksResult,
} from "@/shared/api/types";
import { ActionError, actionClient } from "@/shared/lib/safe-action";
import { isApiError } from "@/shared/api/errors";
import { z } from "zod";
import { revalidatePath, revalidateTag } from "next/cache";

export const getPublicInvoice = cache(
  async (token: string): Promise<PublicInvoice> => {
    return apiFetch<PublicInvoice>(`/api/public/invoices/${encodeURIComponent(token)}`, {
      skipAuth: true,
      cache: "no-store",
    });
  },
);

export async function getInvoicePublicLink(id: string): Promise<PublicLink> {
  return apiFetch<PublicLink>(`/api/invoices/${id}/public-link`, {
    next: { tags: [`invoice-${id}`], revalidate: 10 },
  });
}

export const setInvoicePublicLinkAction = actionClient
  .inputSchema(
    z.object({
      id: z.string().uuid(),
      enabled: z.boolean(),
      expiresInDays: z.number().int().min(1).max(365).optional(),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      const data = await apiFetch<PublicLink>(
        `/api/invoices/${parsedInput.id}/public-link`,
        {
          method: "PUT",
          body: {
            enabled: parsedInput.enabled,
            expiresInDays: parsedInput.expiresInDays ?? (parsedInput.enabled ? 90 : null),
          },
        },
      );
      revalidatePath(`/invoices/${parsedInput.id}`);
      return data;
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message);
      throw error;
    }
  });

export const rotateInvoicePublicLinkAction = actionClient
  .inputSchema(z.object({ id: z.string().uuid() }))
  .action(async ({ parsedInput }) => {
    try {
      const data = await apiFetch<PublicLink>(
        `/api/invoices/${parsedInput.id}/public-link/rotate`,
        { method: "POST" },
      );
      revalidatePath(`/invoices/${parsedInput.id}`);
      return data;
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message);
      throw error;
    }
  });

export const revokeAllPublicLinksAction = actionClient.action(async () => {
  try {
    const data = await apiFetch<RevokeAllPublicLinksResult>(
      "/api/invoices/public-links/revoke-all",
      { method: "POST" },
    );
    revalidateTag("invoices", "max");
    revalidatePath("/invoices");
    revalidatePath("/settings/company");
    return data;
  } catch (error) {
    if (isApiError(error)) throw new ActionError(error.message);
    throw error;
  }
});
