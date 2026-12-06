"use server";

import { apiFetchFormData } from "@/shared/api/client";
import { isApiError } from "@/shared/api/errors";
import type { ExpenseOcrResponse } from "@/shared/api/types";
import { ActionError } from "@/shared/lib/safe-action";

export async function parseExpenseOcrAction(
  formData: FormData,
): Promise<ExpenseOcrResponse> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    throw new ActionError("Vyber súbor dokladu (PDF alebo obrázok).");
  }

  const body = new FormData();
  body.append("file", file, file.name);

  try {
    return await apiFetchFormData<ExpenseOcrResponse>(
      "/api/expenses/ocr",
      body,
    );
  } catch (error) {
    if (isApiError(error)) throw ActionError.fromApi(error);
    throw error;
  }
}
