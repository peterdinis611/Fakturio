"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { returnValidationErrors } from "next-safe-action";
import { cache } from "react";
import { apiFetch, apiFetchFormData } from "@/shared/api/client";
import { isApiError } from "@/shared/api/errors";
import type {
  CompanyBank,
  CompanyCompleteness,
  CompanyEInvoiceSettings,
  CompanySettings,
  CompanySummary,
  MfEinvoiceKeyPair,
  UpdateCompanyBankInput,
} from "@/shared/api/types";
import { z } from "zod";
import { ActionError, actionClient } from "@/shared/lib/safe-action";
import {
  clearOnboardingSkipped,
  setOnboardingSkipped,
} from "@/shared/lib/onboarding";
import { companySchema } from "@/entities/company/model/schema";
import { LOGO_MAX_BYTES, LOGO_TYPES } from "@/features/company/model/logo";

export const getCompany = cache(async (): Promise<CompanySettings> => {
  return apiFetch<CompanySettings>("/api/company", {
    next: { tags: ["company"], revalidate: 60 },
  });
});

export const getCompanySummary = cache(async (): Promise<CompanySummary> => {
  return apiFetch<CompanySummary>("/api/company/summary", {
    next: { tags: ["company"], revalidate: 60 },
  });
});

export const getCompanyStatus = cache(async (): Promise<CompanyCompleteness> => {
  return apiFetch<CompanyCompleteness>("/api/company/status", {
    next: { tags: ["company"], revalidate: 60 },
  });
});

export const getCompanyBank = cache(async (): Promise<CompanyBank> => {
  return apiFetch<CompanyBank>("/api/company/bank", {
    next: { tags: ["company"], revalidate: 60 },
  });
});

export const updateCompanyAction = actionClient
  .inputSchema(companySchema)
  .action(async ({ parsedInput }) => {
    try {
      const data = await apiFetch<CompanySettings>("/api/company", {
        method: "PUT",
        body: parsedInput,
      });
      if (parsedInput.name.trim()) {
        await clearOnboardingSkipped();
      }
      revalidateTag("company", "max");
      revalidateTag("audit-logs", "max");
      revalidatePath("/", "layout");
      revalidatePath("/settings/company");
      revalidatePath("/onboarding");
      revalidatePath("/logs");
      return data;
    } catch (error) {
      if (isApiError(error)) {
        const fields = error.fieldErrors();
        if (Object.keys(fields).length > 0) {
          returnValidationErrors(
            companySchema,
            Object.fromEntries(
              Object.entries(fields).map(([key, message]) => [
                key,
                { _errors: [message] },
              ]),
            ) as never,
          );
        }
        throw ActionError.fromApi(error);
      }
      throw error;
    }
  });

/** Soft-skip: allow app access and finish company setup later. */
export async function skipOnboardingAction(): Promise<void> {
  await setOnboardingSkipped();
  revalidatePath("/", "layout");
  revalidatePath("/onboarding");
}

export async function uploadCompanyLogoAction(
  formData: FormData,
): Promise<CompanySettings> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    throw new ActionError("Vyber súbor s logom.");
  }
  if (file.size > LOGO_MAX_BYTES) {
    throw new ActionError("Logo môže mať najviac 2 MB.");
  }
  if (file.type && !LOGO_TYPES.has(file.type)) {
    throw new ActionError("Povolené formáty: PNG, JPEG, WebP, SVG.");
  }

  const body = new FormData();
  body.append("file", file, file.name);

  try {
    const data = await apiFetchFormData<CompanySettings>(
      "/api/company/logo",
      body,
    );
    revalidateTag("company", "max");
    revalidatePath("/", "layout");
    revalidatePath("/profile");
    revalidatePath("/settings/company");
    return data;
  } catch (error) {
    if (isApiError(error)) throw ActionError.fromApi(error);
    throw error;
  }
}

const companyBankPatchSchema = z
  .object({
    bankIban: z.string().nullable().optional(),
    bankBic: z.string().nullable().optional(),
    bankName: z.string().nullable().optional(),
    defaultPaymentMethod: z.string().nullable().optional(),
    defaultConstantSymbol: z.string().nullable().optional(),
    fioBankToken: z.string().nullable().optional(),
  })
  .refine(
    (v) =>
      v.bankIban !== undefined ||
      v.bankBic !== undefined ||
      v.bankName !== undefined ||
      v.defaultPaymentMethod !== undefined ||
      v.defaultConstantSymbol !== undefined ||
      v.fioBankToken !== undefined,
    { message: "Uveď aspoň jedno bankové pole" },
  );

export const updateCompanyBankAction = actionClient
  .inputSchema(companyBankPatchSchema)
  .action(async ({ parsedInput }) => {
    try {
      const data = await apiFetch<CompanySettings>("/api/company/bank", {
        method: "PATCH",
        body: parsedInput satisfies UpdateCompanyBankInput,
      });
      revalidateTag("company", "max");
      revalidatePath("/settings/company");
      revalidatePath("/payments/import");
      return data;
    } catch (error) {
      if (isApiError(error)) throw ActionError.fromApi(error);
      throw error;
    }
  });

const companyEInvoiceSchema = z.object({
  mfEinvoiceUserId: z.number().int().nullable().optional(),
  mfEinvoicePrivateKeyPem: z.string().optional(),
  mfEinvoiceUseDev: z.boolean().optional(),
  clearMfPrivateKey: z.boolean().optional(),
  peppolParticipantId: z.string().nullable().optional(),
  peppolClientId: z.string().nullable().optional(),
  peppolClientSecret: z.string().optional(),
  clearPeppolClientSecret: z.boolean().optional(),
});

export const getCompanyEInvoice = cache(async (): Promise<CompanyEInvoiceSettings> => {
  return apiFetch<CompanyEInvoiceSettings>("/api/company/einvoice", {
    next: { tags: ["company"], revalidate: 60 },
  });
});

export const getCompanyEInvoiceAction = actionClient.action(async () => {
  try {
    return await getCompanyEInvoice();
  } catch (error) {
    if (isApiError(error)) throw ActionError.fromApi(error);
    throw error;
  }
});

export const updateCompanyEInvoiceAction = actionClient
  .inputSchema(companyEInvoiceSchema)
  .action(async ({ parsedInput }) => {
    try {
      const data = await apiFetch<CompanyEInvoiceSettings>("/api/company/einvoice", {
        method: "PUT",
        body: parsedInput,
      });
      revalidateTag("company", "max");
      revalidatePath("/settings/company");
      return data;
    } catch (error) {
      if (isApiError(error)) throw ActionError.fromApi(error);
      throw error;
    }
  });

export const generateMfEinvoiceKeyAction = actionClient.action(async () => {
  try {
    return await apiFetch<MfEinvoiceKeyPair>("/api/company/einvoice/generate-key", {
      method: "POST",
      cache: "no-store",
    });
  } catch (error) {
    if (isApiError(error)) throw ActionError.fromApi(error);
    throw error;
  }
});

export async function deleteCompanyLogoAction(): Promise<CompanySettings> {
  try {
    const data = await apiFetch<CompanySettings>("/api/company/logo", {
      method: "DELETE",
    });
    revalidateTag("company", "max");
    revalidatePath("/", "layout");
    revalidatePath("/profile");
    revalidatePath("/settings/company");
    return data;
  } catch (error) {
    if (isApiError(error)) throw ActionError.fromApi(error);
    throw error;
  }
}
