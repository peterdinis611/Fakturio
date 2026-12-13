"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import type { Editor } from "@tiptap/react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "@/shared/toast";
import { actionErrorMessage } from "@/shared/lib/action-utils";
import {
  aiDraftEmailTemplateAction,
  deleteEmailTemplateAction,
  previewEmailTemplateAction,
  upsertEmailTemplateAction,
} from "@/features/email-templates/api/email-templates";
import {
  EMAIL_FONTS,
  EMAIL_TEMPLATE_KINDS,
  HEX_COLOR,
  TOKENS_BY_KIND,
  draftFromTemplate,
  emptyDraft,
} from "@/features/email-templates/model/constants";
import type {
  EmailTemplate,
  EmailTemplateDraft,
  EmailTemplateKind,
  EmailTemplatePreview,
} from "@/features/email-templates/model/types";
import { EmailBodyEditor } from "@/features/email-templates/ui/email-body-editor";
import {
  Check,
  Code2,
  Eye,
  Minus,
  Pilcrow,
  Heading2,
  Link2,
  Mail,
  Save,
  Sparkles,
  Table2,
  Trash2,
  X,
} from "@/shared/icons";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Spinner } from "@/shared/ui/spinner";
import { Textarea } from "@/shared/ui/textarea";

type Props = {
  /** Existing template to edit, or null to start a new one of `initialKind`. */
  template: EmailTemplate | null;
  initialKind: EmailTemplateKind;
  onSaved: (template: EmailTemplate) => void;
  onDeleted: (id: string) => void;
  onClose: () => void;
};

const PREVIEW_DEBOUNCE_MS = 650;

function Panel({
  index,
  title,
  aside,
  children,
  className,
}: {
  index: string;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-[6px] border border-border bg-surface",
        className,
      )}
    >
      <header className="flex items-center gap-2 border-b border-rule bg-raised/40 px-3 py-1.5">
        <span className="font-mono text-[10.5px] tracking-[0.12em] text-faint">
          {index}
        </span>
        <h3 className="text-[11.5px] font-semibold tracking-[0.1em] text-ink uppercase">
          {title}
        </h3>
        {aside ? <div className="ml-auto">{aside}</div> : null}
      </header>
      <div className="space-y-3 p-3">{children}</div>
    </section>
  );
}

function ColorField({
  id,
  label,
  value,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const valid = HEX_COLOR.test(value);
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          aria-label={label}
          value={valid ? value : "#000000"}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="size-9 shrink-0 cursor-pointer rounded-[4px] border border-border bg-ground p-0.5 disabled:opacity-50"
        />
        <Input
          id={id}
          value={value}
          disabled={disabled}
          maxLength={7}
          spellCheck={false}
          aria-invalid={!valid}
          onChange={(e) => onChange(e.target.value.trim())}
          className="data-num h-9 font-mono uppercase"
        />
      </div>
    </div>
  );
}

function escapeAttr(s: string) {
  return s.replace(/"/g, "&quot;");
}

export function EmailTemplateEditor({
  template,
  initialKind,
  onSaved,
  onDeleted,
  onClose,
}: Props) {
  const t = useTranslations("EmailTemplates");
  const locale = useLocale();

  const initial = useMemo(
    () => (template ? draftFromTemplate(template) : emptyDraft(initialKind)),
    [template, initialKind],
  );
  const [draft, setDraft] = useState<EmailTemplateDraft>(initial);
  const [baseline, setBaseline] = useState<string>(() =>
    JSON.stringify(initial),
  );
  const dirty = JSON.stringify(draft) !== baseline;

  const [saving, startSave] = useTransition();
  const [deleting, startDelete] = useTransition();
  const [aiPending, startAi] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const busy = saving || deleting || aiPending;

  const [editor, setEditor] = useState<Editor | null>(null);
  const subjectRef = useRef<HTMLInputElement>(null);
  const lastFocus = useRef<"subject" | "body">("body");

  const [aiInstructions, setAiInstructions] = useState("");
  const [showText, setShowText] = useState(Boolean(initial.textBody));

  const [preview, setPreview] = useState<EmailTemplatePreview | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewTab, setPreviewTab] = useState<"html" | "text">("html");
  const previewSeq = useRef(0);

  const patch = useCallback(
    <K extends keyof EmailTemplateDraft>(key: K, value: EmailTemplateDraft[K]) =>
      setDraft((d) => ({ ...d, [key]: value })),
    [],
  );
  const setBody = useCallback((html: string) => patch("htmlBody", html), [patch]);
  const markBody = useCallback(() => {
    lastFocus.current = "body";
  }, []);

  /* ── live preview (debounced) ────────────────────────────────────────── */
  const colorsOk =
    HEX_COLOR.test(draft.primaryColor) &&
    HEX_COLOR.test(draft.backgroundColor) &&
    HEX_COLOR.test(draft.textColor);

  useEffect(() => {
    if (!colorsOk) return;
    const seq = ++previewSeq.current;
    const timer = window.setTimeout(async () => {
      setPreviewing(true);
      const result = await previewEmailTemplateAction({
        kind: draft.kind,
        subjectTemplate: draft.subjectTemplate,
        htmlBody: draft.htmlBody,
        textBody: draft.textBody,
        primaryColor: draft.primaryColor,
        backgroundColor: draft.backgroundColor,
        textColor: draft.textColor,
        fontFamily: draft.fontFamily,
        showLogo: draft.showLogo,
      }).catch(() => null);
      if (seq !== previewSeq.current) return;
      setPreviewing(false);
      if (result?.data) {
        setPreview(result.data);
        setPreviewError(null);
      } else {
        setPreviewError(
          (result && actionErrorMessage(result)) || t("previewFailed"),
        );
      }
    }, PREVIEW_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [
    draft.kind,
    draft.subjectTemplate,
    draft.htmlBody,
    draft.textBody,
    draft.primaryColor,
    draft.backgroundColor,
    draft.textColor,
    draft.fontFamily,
    draft.showLogo,
    colorsOk,
    t,
  ]);

  const srcDoc = useMemo(() => {
    if (!preview) return "";
    return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;padding:0;background:#e9ebef}body{padding:16px}a{cursor:pointer}</style></head><body>${preview.html}</body></html>`;
  }, [preview]);

  /* ── inserting tokens / elements ─────────────────────────────────────── */
  function insertToken(token: string) {
    const text = `{{${token}}}`;
    if (lastFocus.current === "subject" && subjectRef.current) {
      const el = subjectRef.current;
      const start = el.selectionStart ?? el.value.length;
      const end = el.selectionEnd ?? start;
      const next = el.value.slice(0, start) + text + el.value.slice(end);
      patch("subjectTemplate", next);
      const caret = start + text.length;
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(caret, caret);
      });
      return;
    }
    editor?.chain().focus().insertContent(text).run();
  }

  function ctaToken() {
    return draft.kind === "invite" ? "acceptUrl" : "publicUrl";
  }

  function insertHeading() {
    editor?.chain().focus().toggleHeading({ level: 2 }).run();
  }
  function insertParagraph() {
    editor?.chain().focus().setParagraph().run();
  }
  function insertCta() {
    if (!editor) return;
    const label = draft.kind === "invite" ? t("ctaInvite") : t("ctaInvoice");
    const style = `display:inline-block;padding:10px 18px;background-color:${draft.primaryColor};color:#ffffff;text-decoration:none;border-radius:3px;font-weight:bold`;
    editor
      .chain()
      .focus()
      .insertContent(
        `<p><a href="{{${ctaToken()}}}" style="${escapeAttr(style)}">${label}</a></p>`,
      )
      .run();
  }
  function insertDivider() {
    editor?.chain().focus().setHorizontalRule().run();
  }
  function insertDetailsTable() {
    if (!editor) return;
    const rows: [string, string][] = [
      [t("tableDoc"), "{{invoiceNumber}}"],
      [t("tableTotal"), "{{total}} {{currency}}"],
      [t("tableDue"), "{{dueDate}}"],
      [t("tableVs"), "{{variableSymbol}}"],
      [t("tableIban"), "{{iban}}"],
    ];
    const html = `<table><tbody>${rows
      .map(([k, v]) => `<tr><td><strong>${k}</strong></td><td>${v}</td></tr>`)
      .join("")}</tbody></table><p></p>`;
    editor.chain().focus().insertContent(html).run();
  }

  /* ── validation + persistence ────────────────────────────────────────── */
  function validate(): string | null {
    if (!draft.name.trim()) return t("errName");
    if (!draft.subjectTemplate.trim()) return t("errSubject");
    if (!draft.htmlBody.trim()) return t("errBody");
    if (!colorsOk) return t("errColor");
    return null;
  }

  function persist(next: EmailTemplateDraft, successMessage: string) {
    const problem = validate();
    if (problem) {
      toast.error(problem);
      return;
    }
    startSave(async () => {
      const result = await upsertEmailTemplateAction({
        id: next.id,
        kind: next.kind,
        name: next.name.trim(),
        subjectTemplate: next.subjectTemplate.trim(),
        htmlBody: next.htmlBody,
        textBody: next.textBody,
        primaryColor: next.primaryColor,
        backgroundColor: next.backgroundColor,
        textColor: next.textColor,
        fontFamily: next.fontFamily,
        showLogo: next.showLogo,
        isActive: next.isActive,
      }).catch(() => null);
      if (!result?.data) {
        toast.error((result && actionErrorMessage(result)) || t("saveFailed"));
        return;
      }
      const saved = result.data;
      const synced: EmailTemplateDraft = {
        ...next,
        id: saved.id,
        isActive: saved.isActive,
      };
      setDraft(synced);
      setBaseline(JSON.stringify(synced));
      toast.success(successMessage);
      onSaved(saved);
    });
  }

  function save() {
    persist(draft, t("saved"));
  }

  function activate() {
    persist({ ...draft, isActive: true }, t("activated"));
  }

  function remove() {
    if (!draft.id) return;
    const id = draft.id;
    startDelete(async () => {
      const result = await deleteEmailTemplateAction({ id }).catch(() => null);
      if (!result?.data) {
        toast.error(
          (result && actionErrorMessage(result)) || t("deleteFailed"),
        );
        setConfirmDelete(false);
        return;
      }
      toast.success(t("deleted"));
      onDeleted(id);
    });
  }

  function runAi() {
    startAi(async () => {
      const result = await aiDraftEmailTemplateAction({
        kind: draft.kind,
        instructions: aiInstructions.trim() || undefined,
        locale,
      }).catch(() => null);
      if (!result?.data) {
        toast.error((result && actionErrorMessage(result)) || t("aiFailed"));
        return;
      }
      const d = result.data;
      setDraft((cur) => ({
        ...cur,
        subjectTemplate: d.subjectTemplate,
        htmlBody: d.htmlBody,
        textBody: d.textBody ?? "",
        name: cur.name.trim() ? cur.name : t(`kind_${cur.kind}`),
      }));
      if (d.textBody) setShowText(true);
      if (d.usedAi) toast.success(t("aiApplied"));
      else toast.warning(t("aiFallbackApplied"));
    });
  }

  function changeKind(kind: EmailTemplateKind) {
    if (draft.id) return;
    patch("kind", kind);
  }

  const tokens = TOKENS_BY_KIND[draft.kind];
  const nameInvalid = !draft.name.trim();

  return (
    <div className="space-y-3">
      {/* ── command bar ─────────────────────────────────────────────────── */}
      <div className="sticky top-0 z-20 -mx-1 flex flex-wrap items-center gap-2 rounded-[6px] border border-ink bg-ink px-3 py-2 text-ground shadow-[0_6px_0_-2px_var(--rule)]">
        <Mail className="size-4 opacity-80" aria-hidden />
        <div className="min-w-0">
          <p className="font-mono text-[10px] tracking-[0.14em] uppercase opacity-60">
            {draft.id ? t("editorEdit") : t("editorNew")} · {t(`kind_${draft.kind}`)}
          </p>
          <p className="truncate text-[14px] font-medium">
            {draft.name.trim() || t("untitled")}
          </p>
        </div>
        {dirty ? (
          <span className="rounded-[3px] bg-ground/15 px-1.5 py-0.5 font-mono text-[10px] tracking-[0.08em] uppercase">
            {t("unsaved")}
          </span>
        ) : null}
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {draft.id && !draft.isActive ? (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={activate}
            >
              <Check className="size-3.5" aria-hidden />
              {t("setActive")}
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={busy || !dirty}
            onClick={save}
          >
            {saving ? (
              <Spinner size="sm" label={t("saving")} />
            ) : (
              <Save className="size-3.5" aria-hidden />
            )}
            {saving ? t("saving") : t("save")}
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            className="text-ground hover:bg-ground/15 hover:text-ground"
            aria-label={t("close")}
            title={t("close")}
            onClick={onClose}
          >
            <X className="size-4" aria-hidden />
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {/* ── LEFT: editor ───────────────────────────────────────────────── */}
        <div className="space-y-3">
          <Panel index="01" title={t("secBasics")}>
            <div className="grid gap-1.5">
              <Label>{t("kind")}</Label>
              <div
                role="radiogroup"
                aria-label={t("kind")}
                className="grid grid-cols-3 gap-1 rounded-[4px] border border-border bg-raised/40 p-1"
              >
                {EMAIL_TEMPLATE_KINDS.map((k) => {
                  const on = draft.kind === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={Boolean(draft.id) || busy}
                      onClick={() => changeKind(k)}
                      className={cn(
                        "rounded-[3px] px-2 py-1.5 text-[13px] transition-colors disabled:cursor-not-allowed",
                        on
                          ? "bg-ink font-medium text-ground"
                          : "text-muted-foreground hover:bg-surface hover:text-ink disabled:opacity-50",
                      )}
                    >
                      {t(`kind_${k}`)}
                    </button>
                  );
                })}
              </div>
              {draft.id ? (
                <p className="text-[12px] text-faint">{t("kindLocked")}</p>
              ) : null}
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="et-name">{t("name")}</Label>
              <Input
                id="et-name"
                value={draft.name}
                maxLength={120}
                disabled={busy}
                aria-invalid={nameInvalid && dirty}
                placeholder={t("namePlaceholder")}
                onChange={(e) => patch("name", e.target.value)}
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="et-subject">{t("subject")}</Label>
              <Input
                id="et-subject"
                ref={subjectRef}
                value={draft.subjectTemplate}
                maxLength={300}
                disabled={busy}
                placeholder={t("subjectPlaceholder")}
                className="font-mono text-[13px]"
                onFocus={() => {
                  lastFocus.current = "subject";
                }}
                onChange={(e) => patch("subjectTemplate", e.target.value)}
              />
              <p className="text-[12px] text-faint">{t("subjectHint")}</p>
            </div>
          </Panel>

          <Panel
            index="02"
            title={t("secAi")}
            aside={
              <Badge variant="outline" className="font-mono text-[10px]">
                AI
              </Badge>
            }
          >
            <p className="text-[12.5px] text-muted-foreground">{t("aiHint")}</p>
            <Textarea
              value={aiInstructions}
              maxLength={1000}
              disabled={busy}
              rows={2}
              placeholder={t("aiInstructionsPlaceholder")}
              onChange={(e) => setAiInstructions(e.target.value)}
              className="min-h-16 text-[13px]"
              aria-label={t("aiInstructions")}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={runAi}
            >
              {aiPending ? (
                <Spinner size="sm" label={t("aiGenerating")} />
              ) : (
                <Sparkles className="size-3.5" aria-hidden />
              )}
              {aiPending ? t("aiGenerating") : t("aiGenerate")}
            </Button>
          </Panel>

          <Panel index="03" title={t("secBody")}>
            <div className="space-y-2">
              <p className="font-mono text-[10.5px] tracking-[0.1em] text-faint uppercase">
                {t("tokens")}
              </p>
              <div className="flex flex-wrap gap-1">
                {tokens.map((token) => (
                  <button
                    key={token}
                    type="button"
                    disabled={busy}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => insertToken(token)}
                    className="rounded-[3px] border border-border bg-ground px-1.5 py-0.5 font-mono text-[11.5px] text-ink transition-colors hover:border-ink hover:bg-ink hover:text-ground disabled:opacity-50"
                  >
                    {`{{${token}}}`}
                  </button>
                ))}
              </div>
              <p className="text-[12px] text-faint">{t("tokensHint")}</p>
            </div>

            <div className="space-y-2">
              <p className="font-mono text-[10.5px] tracking-[0.1em] text-faint uppercase">
                {t("elements")}
              </p>
              <div className="flex flex-wrap gap-1">
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={busy || !editor}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={insertHeading}
                >
                  <Heading2 className="size-3" aria-hidden />
                  {t("elHeading")}
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={busy || !editor}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={insertParagraph}
                >
                  <Pilcrow className="size-3" aria-hidden />
                  {t("elParagraph")}
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={busy || !editor}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={insertCta}
                >
                  <Link2 className="size-3" aria-hidden />
                  {t("elCta")}
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={busy || !editor}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={insertDivider}
                >
                  <Minus className="size-3" aria-hidden />
                  {t("elDivider")}
                </Button>
                {draft.kind !== "invite" ? (
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    disabled={busy || !editor}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={insertDetailsTable}
                  >
                    <Table2 className="size-3" aria-hidden />
                    {t("elDetails")}
                  </Button>
                ) : null}
              </div>
            </div>

            <EmailBodyEditor
              id="et-body"
              value={draft.htmlBody}
              onChange={setBody}
              onEditor={setEditor}
              onFocus={markBody}
              disabled={busy}
              placeholder={t("bodyPlaceholder")}
            />

            <div className="border-t border-rule pt-2">
              <button
                type="button"
                onClick={() => setShowText((v) => !v)}
                aria-expanded={showText}
                className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase hover:text-ink"
              >
                <Code2 className="size-3" aria-hidden />
                {t("plainText")}
                <span aria-hidden>{showText ? "−" : "+"}</span>
              </button>
              {showText ? (
                <div className="mt-2 grid gap-1.5">
                  <Textarea
                    value={draft.textBody}
                    maxLength={32000}
                    disabled={busy}
                    rows={5}
                    className="font-mono text-[12.5px]"
                    aria-label={t("plainText")}
                    onChange={(e) => patch("textBody", e.target.value)}
                  />
                  <p className="text-[12px] text-faint">{t("plainTextHint")}</p>
                </div>
              ) : null}
            </div>
          </Panel>

          <Panel index="04" title={t("secBranding")}>
            <div className="grid gap-3 sm:grid-cols-3">
              <ColorField
                id="et-primary"
                label={t("primaryColor")}
                value={draft.primaryColor}
                disabled={busy}
                onChange={(v) => patch("primaryColor", v)}
              />
              <ColorField
                id="et-bg"
                label={t("backgroundColor")}
                value={draft.backgroundColor}
                disabled={busy}
                onChange={(v) => patch("backgroundColor", v)}
              />
              <ColorField
                id="et-fg"
                label={t("textColor")}
                value={draft.textColor}
                disabled={busy}
                onChange={(v) => patch("textColor", v)}
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="et-font">{t("fontFamily")}</Label>
              <Select
                value={draft.fontFamily}
                disabled={busy}
                onValueChange={(v) => v && patch("fontFamily", v)}
              >
                <SelectTrigger id="et-font" className="w-full">
                  <SelectValue>
                    {(v: string | null) => (
                      <span
                        style={{ fontFamily: v ?? undefined }}
                        className="truncate"
                      >
                        {EMAIL_FONTS.find((f) => f.value === v)?.label ?? v}
                      </span>
                    )}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {EMAIL_FONTS.map((f) => (
                    <SelectItem key={f.value} value={f.value}>
                      <span style={{ fontFamily: f.value }}>{f.label}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <label
              htmlFor="et-logo"
              className="flex cursor-pointer items-start gap-3 rounded-[4px] py-1"
            >
              <Checkbox
                id="et-logo"
                checked={draft.showLogo}
                disabled={busy}
                onCheckedChange={(v) => patch("showLogo", v === true)}
                className="mt-0.5"
              />
              <span>
                <span className="block text-[14px] font-medium text-ink">
                  {t("showLogo")}
                </span>
                <span className="mt-0.5 block text-[12px] text-muted-foreground">
                  {t("showLogoHint")}
                </span>
              </span>
            </label>
          </Panel>

          <Panel index="05" title={t("secPublish")}>
            <label
              htmlFor="et-active"
              className="flex cursor-pointer items-start gap-3 rounded-[4px] py-1"
            >
              <Checkbox
                id="et-active"
                checked={draft.isActive}
                disabled={busy}
                onCheckedChange={(v) => patch("isActive", v === true)}
                className="mt-0.5"
              />
              <span>
                <span className="block text-[14px] font-medium text-ink">
                  {t("isActive")}
                </span>
                <span className="mt-0.5 block text-[12px] text-muted-foreground">
                  {t("activeHint")}
                </span>
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-2 border-t border-rule pt-3">
              <Button type="button" disabled={busy || !dirty} onClick={save}>
                {saving ? (
                  <Spinner size="sm" label={t("saving")} />
                ) : (
                  <Save className="size-3.5" aria-hidden />
                )}
                {saving ? t("saving") : t("save")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={busy}
                onClick={onClose}
              >
                {t("close")}
              </Button>

              {draft.id ? (
                <div className="ml-auto flex items-center gap-1.5">
                  {confirmDelete ? (
                    <>
                      <span className="text-[12.5px] text-negative">
                        {t("deleteConfirm")}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        disabled={busy}
                        onClick={remove}
                      >
                        {deleting ? (
                          <Spinner size="sm" label={t("deleting")} />
                        ) : (
                          <Trash2 className="size-3.5" aria-hidden />
                        )}
                        {t("deleteYes")}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={busy}
                        onClick={() => setConfirmDelete(false)}
                      >
                        {t("deleteNo")}
                      </Button>
                    </>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={busy}
                      onClick={() => setConfirmDelete(true)}
                    >
                      <Trash2 className="size-3.5" aria-hidden />
                      {t("delete")}
                    </Button>
                  )}
                </div>
              ) : null}
            </div>
          </Panel>
        </div>

        {/* ── RIGHT: live preview ────────────────────────────────────────── */}
        <aside className="lg:sticky lg:top-[4.5rem]">
          <Panel
            index="//"
            title={t("preview")}
            aside={
              <div className="flex items-center gap-2">
                {previewing ? (
                  <Spinner size="sm" label={t("previewLoading")} />
                ) : (
                  <Eye className="size-3.5 text-faint" aria-hidden />
                )}
                <div
                  role="tablist"
                  aria-label={t("preview")}
                  className="flex rounded-[3px] border border-border p-0.5"
                >
                  {(["html", "text"] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={previewTab === tab}
                      onClick={() => setPreviewTab(tab)}
                      className={cn(
                        "rounded-[2px] px-1.5 py-0.5 font-mono text-[10.5px] tracking-[0.06em] uppercase",
                        previewTab === tab
                          ? "bg-ink text-ground"
                          : "text-muted-foreground hover:text-ink",
                      )}
                    >
                      {tab === "html" ? t("previewHtml") : t("previewText")}
                    </button>
                  ))}
                </div>
              </div>
            }
            className="[&>div]:space-y-0 [&>div]:p-0"
          >
            <div className="border-b border-rule bg-raised/30 px-3 py-2">
              <p className="font-mono text-[10px] tracking-[0.12em] text-faint uppercase">
                {t("previewSubject")}
              </p>
              <p className="mt-0.5 min-h-[1.25rem] text-[14px] font-medium break-words text-ink">
                {preview?.subject || (
                  <span className="text-faint">{t("previewEmpty")}</span>
                )}
              </p>
            </div>

            {previewError ? (
              <p
                role="alert"
                className="border-b border-rule bg-negative/5 px-3 py-2 text-[12.5px] text-negative"
              >
                {previewError}
              </p>
            ) : null}

            {previewTab === "html" ? (
              <iframe
                title={t("preview")}
                sandbox=""
                srcDoc={srcDoc}
                className={cn(
                  "block h-[34rem] w-full bg-[#e9ebef] transition-opacity",
                  previewing && "opacity-70",
                )}
              />
            ) : (
              <pre className="h-[34rem] overflow-auto bg-ground px-3 py-3 font-mono text-[12.5px] leading-relaxed whitespace-pre-wrap text-ink">
                {preview?.text || t("previewEmpty")}
              </pre>
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}
