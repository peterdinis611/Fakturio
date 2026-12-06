"use client";

import { useRef, useTransition } from "react";
import { useTranslations } from "next-intl";
import { FileText, Upload } from "@/shared/icons";
import { toast } from "@/shared/toast";
import { parseExpenseOcrAction } from "@/features/expenses/api/ocr";
import type { ExpenseOcrResponse } from "@/shared/api/types";
import { Button } from "@/shared/ui/button";
import { Spinner } from "@/shared/ui/spinner";

const ACCEPT =
  "application/pdf,image/jpeg,image/png,image/webp,image/gif,text/plain";

type Props = {
  onParsed: (result: ExpenseOcrResponse) => void;
};

export function ExpenseOcrPanel({ onParsed }: Props) {
  const t = useTranslations("ExpensesOcr");
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();

  function onFileChange(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file, file.name);

    startTransition(async () => {
      try {
        const result = await parseExpenseOcrAction(formData);
        onParsed(result);
        toast.success(t("parsed", { engine: result.engine }));
      } catch (e) {
        toast.error(e instanceof Error ? e.message : t("failed"));
      }
    });

    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="panel mb-4 flex flex-wrap items-center justify-between gap-3 px-5 py-3">
      <div className="flex min-w-0 items-start gap-2.5">
        <FileText
          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          aria-hidden
        />
        <div className="min-w-0">
          <p className="text-[14px] font-medium text-ink">{t("title")}</p>
          <p className="text-[12px] text-muted-foreground">{t("hint")}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          onChange={(e) => onFileChange(e.target.files)}
        />
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={pending}
          onClick={() => inputRef.current?.click()}
        >
          {pending ? (
            <Spinner size="sm" label={t("scanning")} />
          ) : (
            <Upload className="size-3.5" aria-hidden />
          )}
          {pending ? t("scanning") : t("upload")}
        </Button>
      </div>
    </div>
  );
}
