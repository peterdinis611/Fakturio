"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { apiFetch } from "@/shared/api/client";
import { isApiError } from "@/shared/api/errors";
import type {
  PagedResponse,
  ResumeEntry,
  ResumeProfile,
} from "@/shared/api/types";
import { ActionError, actionClient } from "@/shared/lib/safe-action";

const entryTypeSchema = z.enum([
  "experience",
  "education",
  "certification",
  "language",
  "other",
]);

const optionalDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .nullable()
  .optional();

export async function getResumeProfile(): Promise<ResumeProfile> {
  return apiFetch<ResumeProfile>("/api/resume", {
    next: { tags: ["resume"], revalidate: 30 },
  });
}

export async function listResumeEntries(params?: {
  page?: number;
  pageSize?: number;
  type?: string;
}): Promise<PagedResponse<ResumeEntry>> {
  return apiFetch<PagedResponse<ResumeEntry>>("/api/resume/entries", {
    searchParams: {
      page: params?.page ?? 1,
      pageSize: params?.pageSize ?? 100,
      type: params?.type,
    },
    next: { tags: ["resume"], revalidate: 30 },
  });
}

export async function getResumeEntry(id: string): Promise<ResumeEntry> {
  return apiFetch<ResumeEntry>(`/api/resume/entries/${id}`, {
    next: { tags: ["resume", `resume-entry-${id}`], revalidate: 30 },
  });
}

export const updateResumeProfileAction = actionClient
  .inputSchema(
    z.object({
      fullName: z.string().max(200).optional(),
      headline: z.string().max(300).optional(),
      summary: z.string().max(4000).optional(),
      email: z.string().max(200).optional(),
      phone: z.string().max(50).optional(),
      location: z.string().max(200).optional(),
      website: z.string().max(300).optional(),
      skills: z.string().max(2000).optional(),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      const data = await apiFetch<ResumeProfile>("/api/resume", {
        method: "PUT",
        body: parsedInput,
      });
      revalidateTag("resume", "max");
      revalidatePath("/resume");
      return data;
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message);
      throw error;
    }
  });

export const createResumeEntryAction = actionClient
  .inputSchema(
    z.object({
      type: entryTypeSchema,
      title: z.string().trim().min(1).max(200),
      organization: z.string().max(200).optional(),
      location: z.string().max(200).optional(),
      startDate: optionalDate,
      endDate: optionalDate,
      isCurrent: z.boolean().optional(),
      description: z.string().max(4000).optional(),
      sortOrder: z.number().int().optional(),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      const data = await apiFetch<ResumeEntry>("/api/resume/entries", {
        method: "POST",
        body: {
          type: parsedInput.type,
          title: parsedInput.title,
          organization: parsedInput.organization ?? null,
          location: parsedInput.location ?? null,
          startDate: parsedInput.startDate ?? null,
          endDate: parsedInput.endDate ?? null,
          isCurrent: parsedInput.isCurrent ?? false,
          description: parsedInput.description ?? null,
          sortOrder: parsedInput.sortOrder ?? null,
        },
      });
      revalidateTag("resume", "max");
      revalidatePath("/resume");
      return data;
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message);
      throw error;
    }
  });

export const updateResumeEntryAction = actionClient
  .inputSchema(
    z.object({
      id: z.string().uuid(),
      type: entryTypeSchema.optional(),
      title: z.string().trim().min(1).max(200).optional(),
      organization: z.string().max(200).nullable().optional(),
      location: z.string().max(200).nullable().optional(),
      startDate: optionalDate,
      endDate: optionalDate,
      isCurrent: z.boolean().optional(),
      description: z.string().max(4000).nullable().optional(),
      sortOrder: z.number().int().optional(),
    }),
  )
  .action(async ({ parsedInput }) => {
    const { id, ...body } = parsedInput;
    try {
      const data = await apiFetch<ResumeEntry>(`/api/resume/entries/${id}`, {
        method: "PUT",
        body,
      });
      revalidateTag("resume", "max");
      revalidatePath("/resume");
      return data;
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message);
      throw error;
    }
  });

export const deleteResumeEntryAction = actionClient
  .inputSchema(z.object({ id: z.string().uuid() }))
  .action(async ({ parsedInput }) => {
    try {
      await apiFetch<void>(`/api/resume/entries/${parsedInput.id}`, {
        method: "DELETE",
      });
      revalidateTag("resume", "max");
      revalidatePath("/resume");
      return { ok: true };
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message);
      throw error;
    }
  });
