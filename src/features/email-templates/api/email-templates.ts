"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { apiFetch } from "@/shared/api/client";
import { isApiError } from "@/shared/api/errors";
import { ActionError, actionClient } from "@/shared/lib/safe-action";
import type {
  EmailTemplate,
  EmailTemplateAiDraft,
  EmailTemplatePreview,
} from "@/features/email-templates/model/types";

const kindSchema = z.enum(["invoice", "reminder", "invite"]);
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export async function listEmailTemplates(): Promise<EmailTemplate[]> {
  return apiFetch<EmailTemplate[]>("/api/email-templates", {
    next: { tags: ["email-templates"], revalidate: 15 },
  });
}

export async function getEmailTemplate(id: string): Promise<EmailTemplate> {
  return apiFetch<EmailTemplate>(`/api/email-templates/${id}`, {
    next: { tags: ["email-templates", `email-template-${id}`], revalidate: 15 },
  });
}

const upsertSchema = z.object({
  id: z.string().uuid().optional().nullable(),
  kind: kindSchema,
  name: z.string().trim().min(1).max(120),
  subjectTemplate: z.string().trim().min(1).max(300),
  htmlBody: z.string().min(1).max(64000),
  textBody: z.string().max(32000).optional().nullable(),
  primaryColor: hex,
  backgroundColor: hex,
  textColor: hex,
  fontFamily: z.string().min(1).max(200),
  showLogo: z.boolean(),
  isActive: z.boolean(),
});

export const upsertEmailTemplateAction = actionClient
  .inputSchema(upsertSchema)
  .action(async ({ parsedInput }) => {
    const { id, textBody, ...rest } = parsedInput;
    const body = { ...rest, textBody: textBody?.trim() ? textBody : null };
    try {
      const data = await apiFetch<EmailTemplate>(
        id ? `/api/email-templates/${id}` : "/api/email-templates",
        { method: id ? "PUT" : "POST", body },
      );
      revalidateTag("email-templates", "max");
      revalidatePath("/settings/email-templates");
      return data;
    } catch (error) {
      if (isApiError(error)) throw ActionError.fromApi(error);
      throw error;
    }
  });

export const deleteEmailTemplateAction = actionClient
  .inputSchema(z.object({ id: z.string().uuid() }))
  .action(async ({ parsedInput }) => {
    try {
      await apiFetch<void>(`/api/email-templates/${parsedInput.id}`, {
        method: "DELETE",
      });
      revalidateTag("email-templates", "max");
      revalidatePath("/settings/email-templates");
      return { ok: true };
    } catch (error) {
      if (isApiError(error)) throw ActionError.fromApi(error);
      throw error;
    }
  });

const previewSchema = z.object({
  kind: kindSchema,
  subjectTemplate: z.string().max(300),
  htmlBody: z.string().max(64000),
  textBody: z.string().max(32000).optional().nullable(),
  primaryColor: z.string().max(16).optional(),
  backgroundColor: z.string().max(16).optional(),
  textColor: z.string().max(16).optional(),
  fontFamily: z.string().max(200).optional(),
  showLogo: z.boolean().optional(),
});

export const previewEmailTemplateAction = actionClient
  .inputSchema(previewSchema)
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<EmailTemplatePreview>(
        "/api/email-templates/preview",
        {
          method: "POST",
          body: {
            ...parsedInput,
            textBody: parsedInput.textBody?.trim() || null,
          },
        },
      );
    } catch (error) {
      if (isApiError(error)) throw ActionError.fromApi(error);
      throw error;
    }
  });

const aiDraftSchema = z.object({
  kind: kindSchema,
  tone: z.string().max(60).optional(),
  instructions: z.string().max(1000).optional(),
  locale: z.string().max(10).optional(),
});

export const aiDraftEmailTemplateAction = actionClient
  .inputSchema(aiDraftSchema)
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<EmailTemplateAiDraft>(
        "/api/email-templates/ai-draft",
        {
          method: "POST",
          body: {
            kind: parsedInput.kind,
            tone: parsedInput.tone || null,
            instructions: parsedInput.instructions?.trim() || null,
            locale: parsedInput.locale || null,
          },
        },
      );
    } catch (error) {
      if (isApiError(error)) throw ActionError.fromApi(error);
      throw error;
    }
  });
