"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { apiFetch } from "@/shared/api/client";
import { isApiError } from "@/shared/api/errors";
import type {
  PaymentImportConfirmResponse,
  PaymentImportPreviewResponse,
} from "@/shared/api/types";
import { ActionError, actionClient } from "@/shared/lib/safe-action";

export const previewFioPaymentImportAction = actionClient
  .inputSchema(
    z.object({
      from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Neplatný dátum od"),
      to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Neplatný dátum do"),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<PaymentImportPreviewResponse>(
        "/api/payments/import/fio/preview",
        {
          method: "GET",
          searchParams: { from: parsedInput.from, to: parsedInput.to },
        },
      );
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message);
      throw error;
    }
  });

export const previewPsd2PaymentImportAction = actionClient
  .inputSchema(
    z.object({
      from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Neplatný dátum od"),
      to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Neplatný dátum do"),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<PaymentImportPreviewResponse>(
        "/api/payments/import/psd2/preview",
        {
          method: "GET",
          searchParams: { from: parsedInput.from, to: parsedInput.to },
        },
      );
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message);
      throw error;
    }
  });

export const previewPaymentImportAction = actionClient
  .inputSchema(z.object({ csvText: z.string().min(1, "CSV je povinné") }))
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<PaymentImportPreviewResponse>(
        "/api/payments/import/preview",
        {
          method: "POST",
          body: { csvText: parsedInput.csvText },
        },
      );
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message);
      throw error;
    }
  });

export const confirmPaymentImportAction = actionClient
  .inputSchema(
    z.object({
      rows: z
        .array(
          z.object({
            invoiceId: z.string().uuid(),
            paidAt: z.string().nullable().optional(),
            variableSymbol: z.string().min(1),
            amount: z.number().nullable().optional(),
          }),
        )
        .min(1)
        .max(500),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      const data = await apiFetch<PaymentImportConfirmResponse>(
        "/api/payments/import/confirm",
        {
          method: "POST",
          body: {
            rows: parsedInput.rows.map((r) => ({
              invoiceId: r.invoiceId,
              paidAt: r.paidAt,
              variableSymbol: r.variableSymbol,
              amount: r.amount ?? null,
            })),
          },
        },
      );
      revalidateTag("invoices", "max");
      revalidateTag("reports", "max");
      revalidateTag("reminders", "max");
      revalidateTag("audit-logs", "max");
      revalidatePath("/invoices");
      revalidatePath("/dashboard");
      revalidatePath("/payments/import");
      revalidatePath("/logs");
      return data;
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message);
      throw error;
    }
  });

export type FxPendingPayment = {
  id: string;
  invoiceId: string | null;
  invoiceNumber: string | null;
  amount: number;
  currency: string;
  paidAt: string;
  fxPending: boolean;
};

export type PaymentLedgerItem = {
  id: string;
  invoiceId: string | null;
  invoiceNumber: string | null;
  amount: number;
  currency: string;
  paidAt: string;
  variableSymbol: string | null;
  counterparty: string | null;
  note: string | null;
  source: string;
  unallocated: boolean;
  createdAt: string;
  fxPending: boolean;
};

export async function listFxPending() {
  return apiFetch<FxPendingPayment[]>("/api/payments/fx-pending");
}

export async function listPaymentLedger(params?: {
  from?: string;
  to?: string;
  source?: string;
}) {
  return apiFetch<PaymentLedgerItem[]>("/api/payments/ledger", {
    searchParams: {
      from: params?.from,
      to: params?.to,
      source: params?.source,
    },
  });
}

export const refreshFxAction = actionClient
  .inputSchema(z.object({ id: z.string().uuid() }))
  .action(async ({ parsedInput }) => {
    try {
      const data = await apiFetch<{
        payment: FxPendingPayment;
        fxWarning: string | null;
      }>(`/api/payments/${parsedInput.id}/refresh-fx`, { method: "POST" });
      revalidateTag("invoices", "max");
      revalidateTag("reports", "max");
      revalidateTag("reminders", "max");
      revalidatePath("/dashboard");
      revalidatePath("/payments/import");
      return data;
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message);
      throw error;
    }
  });
