"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { NoteMarkdown } from "@/features/notes/ui/note-markdown";
import { cn } from "@/shared/lib/utils";
import { Textarea } from "@/shared/ui/textarea";

const BODY_LIMIT = 16000;

type Props = {
  id?: string;
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  placeholder?: string;
};

export function MarkdownNoteEditor({
  id,
  value,
  onChange,
  disabled,
  placeholder,
}: Props) {
  const t = useTranslations("Notes");
  const autoId = useId();
  const fieldId = id ?? autoId;
  const [mode, setMode] = useState<"write" | "preview">("write");
  const len = value.length;
  const overLimit = len > BODY_LIMIT;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-[4px] border border-border bg-ground",
        overLimit && "border-negative",
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-rule bg-raised/40 px-2 py-1.5">
        <div
          role="tablist"
          aria-label={t("markdownView")}
          className="inline-flex rounded-[4px] border border-border bg-surface p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "write"}
            disabled={disabled}
            onClick={() => setMode("write")}
            className={cn(
              "rounded-[3px] px-2.5 py-1 text-[12px] font-medium transition-colors",
              mode === "write"
                ? "bg-ink text-ground"
                : "text-muted-foreground hover:text-ink",
            )}
          >
            {t("markdownWrite")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "preview"}
            disabled={disabled}
            onClick={() => setMode("preview")}
            className={cn(
              "rounded-[3px] px-2.5 py-1 text-[12px] font-medium transition-colors",
              mode === "preview"
                ? "bg-ink text-ground"
                : "text-muted-foreground hover:text-ink",
            )}
          >
            {t("markdownPreview")}
          </button>
        </div>
        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
          MD {len}/{BODY_LIMIT}
        </span>
      </div>

      {mode === "write" ? (
        <Textarea
          id={fieldId}
          value={value}
          disabled={disabled}
          placeholder={placeholder ?? t("markdownPlaceholder")}
          spellCheck={false}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            "min-h-[220px] resize-y rounded-none border-0 bg-transparent px-3 py-3 font-mono text-[13px] leading-relaxed shadow-none",
            "focus-visible:border-0 focus-visible:ring-0",
          )}
          aria-invalid={overLimit || undefined}
        />
      ) : (
        <div className="min-h-[220px] px-3 py-3 text-[13px] leading-relaxed text-ink">
          {value.trim() ? (
            <NoteMarkdown source={value} />
          ) : (
            <p className="text-muted-foreground">{t("markdownEmptyPreview")}</p>
          )}
        </div>
      )}

      {overLimit ? (
        <p className="border-t border-rule px-3 py-1.5 text-[12px] text-negative">
          {t("bodyTooLong")}
        </p>
      ) : null}
    </div>
  );
}
