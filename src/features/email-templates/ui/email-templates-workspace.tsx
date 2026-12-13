"use client";

import { useMemo, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { EMAIL_TEMPLATE_KINDS } from "@/features/email-templates/model/constants";
import type {
  EmailTemplate,
  EmailTemplateKind,
} from "@/features/email-templates/model/types";
import { EmailTemplateEditor } from "@/features/email-templates/ui/email-template-editor";
import { AlertTriangle, Mail, Plus } from "@/shared/icons";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";

type Selection =
  | { type: "none" }
  | { type: "existing"; id: string }
  | { type: "new"; kind: EmailTemplateKind; nonce: number };

export function EmailTemplatesWorkspace({
  initial,
  loadFailed = false,
}: {
  initial: EmailTemplate[];
  loadFailed?: boolean;
}) {
  const t = useTranslations("EmailTemplates");
  const format = useFormatter();
  const [templates, setTemplates] = useState<EmailTemplate[]>(initial);
  const [selection, setSelection] = useState<Selection>({ type: "none" });

  const byKind = useMemo(() => {
    const map: Record<EmailTemplateKind, EmailTemplate[]> = {
      invoice: [],
      reminder: [],
      invite: [],
    };
    for (const tpl of templates) map[tpl.kind]?.push(tpl);
    for (const k of EMAIL_TEMPLATE_KINDS) {
      map[k].sort(
        (a, b) =>
          Number(b.isActive) - Number(a.isActive) ||
          b.updatedAt.localeCompare(a.updatedAt),
      );
    }
    return map;
  }, [templates]);

  function handleSaved(saved: EmailTemplate) {
    setTemplates((list) => {
      const next = list
        .filter((x) => x.id !== saved.id)
        // one active template per kind
        .map((x) =>
          saved.isActive && x.kind === saved.kind ? { ...x, isActive: false } : x,
        );
      return [...next, saved];
    });
    setSelection({ type: "existing", id: saved.id });
  }

  function handleDeleted(id: string) {
    setTemplates((list) => list.filter((x) => x.id !== id));
    setSelection({ type: "none" });
  }

  if (selection.type !== "none") {
    const existing =
      selection.type === "existing"
        ? (templates.find((x) => x.id === selection.id) ?? null)
        : null;
    const kind: EmailTemplateKind =
      selection.type === "new" ? selection.kind : (existing?.kind ?? "invoice");
    const key =
      selection.type === "existing"
        ? `t-${selection.id}`
        : `new-${selection.kind}-${selection.nonce}`;

    return (
      <EmailTemplateEditor
        key={key}
        template={existing}
        initialKind={kind}
        onSaved={handleSaved}
        onDeleted={handleDeleted}
        onClose={() => setSelection({ type: "none" })}
      />
    );
  }

  return (
    <div className="space-y-5">
      {loadFailed ? (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-[4px] border border-negative/40 bg-negative/5 px-3 py-2 text-[13px] text-negative"
        >
          <AlertTriangle className="size-4" aria-hidden />
          {t("loadFailed")}
        </p>
      ) : null}

      {EMAIL_TEMPLATE_KINDS.map((kind, i) => {
        const items = byKind[kind];
        return (
          <section
            key={kind}
            aria-labelledby={`et-kind-${kind}`}
            className="overflow-hidden rounded-[6px] border border-border bg-surface"
          >
            <header className="flex flex-wrap items-center gap-3 border-b border-rule bg-raised/40 px-3 py-2">
              <span className="font-mono text-[10.5px] tracking-[0.12em] text-faint">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0">
                <h2
                  id={`et-kind-${kind}`}
                  className="text-[12px] font-semibold tracking-[0.1em] text-ink uppercase"
                >
                  {t(`kind_${kind}`)}
                </h2>
                <p className="text-[12px] text-muted-foreground">
                  {t(`kindHint_${kind}`)}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="ml-auto"
                onClick={() =>
                  setSelection({ type: "new", kind, nonce: Date.now() })
                }
              >
                <Plus className="size-3.5" aria-hidden />
                {t("newTemplate")}
              </Button>
            </header>

            {items.length === 0 ? (
              <p className="flex items-center gap-2 px-3 py-4 text-[13px] text-faint">
                <Mail className="size-3.5" aria-hidden />
                {t("empty")}
              </p>
            ) : (
              <ul className="divide-y divide-rule">
                {items.map((tpl) => (
                  <li key={tpl.id}>
                    <button
                      type="button"
                      onClick={() =>
                        setSelection({ type: "existing", id: tpl.id })
                      }
                      className={cn(
                        "group grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-raised/60",
                      )}
                    >
                      <span
                        aria-hidden
                        className="size-2.5 rounded-full border border-border"
                        style={{ backgroundColor: tpl.primaryColor }}
                      />
                      <span className="min-w-0">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-[14px] font-medium text-ink">
                            {tpl.name}
                          </span>
                          {tpl.isActive ? (
                            <Badge className="font-mono text-[10px] tracking-[0.06em] uppercase">
                              {t("active")}
                            </Badge>
                          ) : null}
                        </span>
                        <span className="block truncate font-mono text-[12px] text-faint">
                          {tpl.subjectTemplate}
                        </span>
                      </span>
                      <span className="flex items-center gap-3">
                        <span className="hidden font-mono text-[11px] text-faint sm:inline">
                          {format.dateTime(new Date(tpl.updatedAt), {
                            dateStyle: "medium",
                          })}
                        </span>
                        <span className="font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase group-hover:text-ink">
                          {t("open")} →
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
