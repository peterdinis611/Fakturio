"use client";

import { useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { toast } from "@/shared/toast";
import { createNoteAction, updateNoteAction } from "@/features/notes/api/notes";
import type { Note } from "@/shared/api/types";
import { actionErrorMessage, toFieldErrors } from "@/shared/lib/action-utils";
import {
  noteSchema,
  type NoteBodyFormat,
  type NoteFormInput,
  type NoteFormValues,
} from "@/entities/note/model/schema";
import { MarkdownNoteEditor } from "@/features/notes/ui/markdown-note-editor";
import { RichTextEditor } from "@/features/notes/ui/rich-text-editor";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Switch } from "@/shared/ui/switch";
import { cn } from "@/shared/lib/utils";

type Props = {
  initial?: Note | null;
  onDone?: () => void;
};

function resolveFormat(note?: Note | null): NoteBodyFormat {
  return note?.bodyFormat === "markdown" ? "markdown" : "html";
}

export function NoteForm({ initial, onDone }: Props) {
  const t = useTranslations("Notes");
  const [pending, startTransition] = useTransition();
  const isEdit = Boolean(initial?.id);

  const {
    register,
    handleSubmit,
    control,
    setError,
    setValue,
    formState: { errors },
  } = useForm<NoteFormInput, unknown, NoteFormValues>({
    resolver: zodResolver(noteSchema),
    defaultValues: {
      title: initial?.title ?? "",
      body: initial?.body ?? "",
      bodyFormat: resolveFormat(initial),
      isPinned: initial?.isPinned ?? false,
    },
  });

  const bodyFormat = useWatch({ control, name: "bodyFormat" }) ?? "html";

  function setFormat(next: NoteBodyFormat) {
    if (next === bodyFormat) return;
    setValue("bodyFormat", next, { shouldDirty: true });
  }

  function submit(values: NoteFormValues) {
    startTransition(async () => {
      const result = isEdit
        ? await updateNoteAction({ ...values, id: initial!.id })
        : await createNoteAction(values);

      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("save"));
        const fieldErrors = toFieldErrors(result?.validationErrors);
        if (fieldErrors) {
          for (const [key, message] of Object.entries(fieldErrors)) {
            setError(key as keyof NoteFormValues, { message });
          }
        }
        return;
      }

      toast.success(isEdit ? t("updated") : t("added"));
      onDone?.();
    });
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(submit)}
      noValidate
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="title">{t("titleLabel")}</Label>
        <Input id="title" disabled={pending} {...register("title")} />
        {errors.title ? (
          <p className="text-xs text-destructive">{errors.title.message}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor="body">{t("bodyLabel")}</Label>
          <div
            role="radiogroup"
            aria-label={t("formatLabel")}
            className="inline-flex rounded-[4px] border border-border bg-raised/50 p-0.5"
          >
            <button
              type="button"
              role="radio"
              aria-checked={bodyFormat === "html"}
              disabled={pending}
              onClick={() => setFormat("html")}
              className={cn(
                "rounded-[3px] px-2.5 py-1 text-[12px] font-medium transition-colors",
                bodyFormat === "html"
                  ? "bg-ink text-ground"
                  : "text-muted-foreground hover:text-ink",
              )}
            >
              {t("formatHtml")}
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={bodyFormat === "markdown"}
              disabled={pending}
              onClick={() => setFormat("markdown")}
              className={cn(
                "rounded-[3px] px-2.5 py-1 text-[12px] font-medium transition-colors",
                bodyFormat === "markdown"
                  ? "bg-ink text-ground"
                  : "text-muted-foreground hover:text-ink",
              )}
            >
              {t("formatMarkdown")}
            </button>
          </div>
        </div>

        <Controller
          control={control}
          name="body"
          render={({ field }) =>
            bodyFormat === "markdown" ? (
              <MarkdownNoteEditor
                id="body"
                value={field.value ?? ""}
                onChange={field.onChange}
                disabled={pending}
                placeholder={t("markdownPlaceholder")}
              />
            ) : (
              <RichTextEditor
                id="body"
                value={field.value ?? ""}
                onChange={field.onChange}
                disabled={pending}
                placeholder={t("placeholder")}
              />
            )
          }
        />
        {bodyFormat === "markdown" ? (
          <p className="text-[12px] text-muted-foreground">{t("markdownHint")}</p>
        ) : null}
        {errors.body ? (
          <p className="text-xs text-destructive">{errors.body.message}</p>
        ) : null}
        {errors.bodyFormat ? (
          <p className="text-xs text-destructive">{errors.bodyFormat.message}</p>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-3 rounded-[4px] border border-border bg-raised/40 px-3 py-2.5">
        <div>
          <Label htmlFor="isPinned" className="font-normal">
            {t("pin")}
          </Label>
          <p className="text-[12px] text-muted-foreground">{t("pinHint")}</p>
        </div>
        <Controller
          control={control}
          name="isPinned"
          render={({ field }) => (
            <Switch
              id="isPinned"
              checked={field.value}
              onCheckedChange={field.onChange}
              disabled={pending}
            />
          )}
        />
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {t("save")}
        </Button>
      </div>
    </form>
  );
}
