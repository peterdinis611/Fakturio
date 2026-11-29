"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Pencil, Plus, Trash2 } from "@/shared/icons";
import {
  createResumeEntryAction,
  deleteResumeEntryAction,
  updateResumeEntryAction,
  updateResumeProfileAction,
} from "@/features/resume/api/resume";
import type { ResumeEntry, ResumeEntryType, ResumeProfile } from "@/shared/api/types";
import { actionErrorMessage } from "@/shared/lib/action-utils";
import { toast } from "@/shared/toast";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import type { AppLocale } from "@/i18n/routing";

const ENTRY_TYPES: ResumeEntryType[] = [
  "experience",
  "education",
  "certification",
  "language",
  "other",
];

type ProfileDraft = {
  fullName: string;
  headline: string;
  summary: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  skills: string;
};

type EntryDraft = {
  type: ResumeEntryType;
  title: string;
  organization: string;
  location: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  description: string;
};

const emptyEntry = (): EntryDraft => ({
  type: "experience",
  title: "",
  organization: "",
  location: "",
  startDate: "",
  endDate: "",
  isCurrent: false,
  description: "",
});

function toProfileDraft(profile: ResumeProfile): ProfileDraft {
  return {
    fullName: profile.fullName ?? "",
    headline: profile.headline ?? "",
    summary: profile.summary ?? "",
    email: profile.email ?? "",
    phone: profile.phone ?? "",
    location: profile.location ?? "",
    website: profile.website ?? "",
    skills: profile.skills ?? "",
  };
}

function toEntryDraft(entry: ResumeEntry): EntryDraft {
  return {
    type: (ENTRY_TYPES.includes(entry.type as ResumeEntryType)
      ? entry.type
      : "other") as ResumeEntryType,
    title: entry.title ?? "",
    organization: entry.organization ?? "",
    location: entry.location ?? "",
    startDate: entry.startDate ?? "",
    endDate: entry.endDate ?? "",
    isCurrent: entry.isCurrent,
    description: entry.description ?? "",
  };
}

function formatRange(
  entry: ResumeEntry,
  locale: AppLocale,
  currentLabel: string,
): string {
  const fmt = (iso: string | null) => {
    if (!iso) return null;
    try {
      return new Date(iso).toLocaleDateString(locale, {
        year: "numeric",
        month: "short",
      });
    } catch {
      return iso;
    }
  };
  const start = fmt(entry.startDate);
  const end = entry.isCurrent ? currentLabel : fmt(entry.endDate);
  if (!start && !end) return "";
  if (start && end) return `${start} – ${end}`;
  return start ?? end ?? "";
}

type Props = {
  profile: ResumeProfile;
  entries: ResumeEntry[];
};

export function ResumePanel({ profile, entries: initialEntries }: Props) {
  const t = useTranslations("Resume");
  const tc = useTranslations("Common");
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [draft, setDraft] = useState(() => toProfileDraft(profile));
  const [entries, setEntries] = useState(initialEntries);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [entryDraft, setEntryDraft] = useState<EntryDraft>(emptyEntry);

  const sorted = useMemo(
    () =>
      [...entries].sort(
        (a, b) =>
          a.sortOrder - b.sortOrder ||
          (b.startDate ?? "").localeCompare(a.startDate ?? ""),
      ),
    [entries],
  );

  function saveProfile() {
    startTransition(async () => {
      const result = await updateResumeProfileAction(draft);
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("saveFailed"));
        return;
      }
      setDraft(toProfileDraft(result.data));
      toast.success(t("profileSaved"));
      router.refresh();
    });
  }

  function openCreate() {
    setEditingId(null);
    setEntryDraft(emptyEntry());
    setCreating(true);
  }

  function openEdit(entry: ResumeEntry) {
    setCreating(false);
    setEditingId(entry.id);
    setEntryDraft(toEntryDraft(entry));
  }

  function cancelEntryForm() {
    setCreating(false);
    setEditingId(null);
    setEntryDraft(emptyEntry());
  }

  function saveEntry() {
    if (!entryDraft.title.trim()) {
      toast.error(t("titleRequired"));
      return;
    }

    startTransition(async () => {
      const payload = {
        type: entryDraft.type,
        title: entryDraft.title.trim(),
        organization: entryDraft.organization.trim() || undefined,
        location: entryDraft.location.trim() || undefined,
        startDate: entryDraft.startDate || null,
        endDate: entryDraft.isCurrent ? null : entryDraft.endDate || null,
        isCurrent: entryDraft.isCurrent,
        description: entryDraft.description.trim() || undefined,
      };

      if (editingId) {
        const result = await updateResumeEntryAction({
          id: editingId,
          ...payload,
        });
        if (!result?.data) {
          toast.error(actionErrorMessage(result ?? {}) ?? t("saveFailed"));
          return;
        }
        setEntries((prev) =>
          prev.map((e) => (e.id === editingId ? result.data! : e)),
        );
        toast.success(t("entryUpdated"));
      } else {
        const result = await createResumeEntryAction(payload);
        if (!result?.data) {
          toast.error(actionErrorMessage(result ?? {}) ?? t("saveFailed"));
          return;
        }
        setEntries((prev) => [...prev, result.data!]);
        toast.success(t("entryAdded"));
      }
      cancelEntryForm();
      router.refresh();
    });
  }

  function removeEntry(id: string) {
    if (!window.confirm(t("deleteConfirm"))) return;
    startTransition(async () => {
      const result = await deleteResumeEntryAction({ id });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("deleteFailed"));
        return;
      }
      setEntries((prev) => prev.filter((e) => e.id !== id));
      if (editingId === id) cancelEntryForm();
      toast.success(t("entryDeleted"));
      router.refresh();
    });
  }

  const showEntryForm = creating || editingId != null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="panel space-y-4 px-5 py-5">
        <div>
          <h2 className="text-[15px] font-medium text-ink">{t("profileTitle")}</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {t("profileDescription")}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            id="resume-fullName"
            label={t("fullName")}
            value={draft.fullName}
            disabled={pending}
            onChange={(v) => setDraft((d) => ({ ...d, fullName: v }))}
          />
          <Field
            id="resume-headline"
            label={t("headline")}
            value={draft.headline}
            disabled={pending}
            onChange={(v) => setDraft((d) => ({ ...d, headline: v }))}
          />
          <Field
            id="resume-email"
            label={t("email")}
            type="email"
            value={draft.email}
            disabled={pending}
            onChange={(v) => setDraft((d) => ({ ...d, email: v }))}
          />
          <Field
            id="resume-phone"
            label={t("phone")}
            value={draft.phone}
            disabled={pending}
            onChange={(v) => setDraft((d) => ({ ...d, phone: v }))}
          />
          <Field
            id="resume-location"
            label={t("location")}
            value={draft.location}
            disabled={pending}
            onChange={(v) => setDraft((d) => ({ ...d, location: v }))}
          />
          <Field
            id="resume-website"
            label={t("website")}
            value={draft.website}
            disabled={pending}
            onChange={(v) => setDraft((d) => ({ ...d, website: v }))}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="resume-summary">{t("summary")}</Label>
          <Textarea
            id="resume-summary"
            rows={3}
            value={draft.summary}
            disabled={pending}
            onChange={(e) =>
              setDraft((d) => ({ ...d, summary: e.target.value }))
            }
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="resume-skills">{t("skills")}</Label>
          <Textarea
            id="resume-skills"
            rows={2}
            value={draft.skills}
            disabled={pending}
            placeholder={t("skillsHint")}
            onChange={(e) =>
              setDraft((d) => ({ ...d, skills: e.target.value }))
            }
          />
        </div>

        <div className="flex justify-end border-t border-rule pt-4">
          <Button type="button" disabled={pending} onClick={saveProfile}>
            {tc("save")}
          </Button>
        </div>
      </section>

      <section className="panel space-y-4 px-5 py-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-medium text-ink">{t("entriesTitle")}</h2>
            <p className="mt-1 text-[13px] text-muted-foreground">
              {t("entriesDescription")}
            </p>
          </div>
          {!showEntryForm ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={openCreate}
            >
              <Plus className="size-3.5" aria-hidden />
              {t("addEntry")}
            </Button>
          ) : null}
        </div>

        {showEntryForm ? (
          <div className="space-y-3 rounded-[4px] border border-border bg-raised/20 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="entry-type">{t("type")}</Label>
                <select
                  id="entry-type"
                  className="h-9 w-full rounded-[4px] border border-border bg-raised px-2 text-[13px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
                  value={entryDraft.type}
                  disabled={pending}
                  onChange={(e) =>
                    setEntryDraft((d) => ({
                      ...d,
                      type: e.target.value as ResumeEntryType,
                    }))
                  }
                >
                  {ENTRY_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {t(`type_${type}`)}
                    </option>
                  ))}
                </select>
              </div>
              <Field
                id="entry-title"
                label={t("entryTitle")}
                value={entryDraft.title}
                disabled={pending}
                onChange={(v) => setEntryDraft((d) => ({ ...d, title: v }))}
              />
              <Field
                id="entry-org"
                label={t("organization")}
                value={entryDraft.organization}
                disabled={pending}
                onChange={(v) =>
                  setEntryDraft((d) => ({ ...d, organization: v }))
                }
              />
              <Field
                id="entry-loc"
                label={t("location")}
                value={entryDraft.location}
                disabled={pending}
                onChange={(v) => setEntryDraft((d) => ({ ...d, location: v }))}
              />
              <Field
                id="entry-start"
                label={t("startDate")}
                type="date"
                value={entryDraft.startDate}
                disabled={pending}
                onChange={(v) => setEntryDraft((d) => ({ ...d, startDate: v }))}
              />
              <Field
                id="entry-end"
                label={t("endDate")}
                type="date"
                value={entryDraft.endDate}
                disabled={pending || entryDraft.isCurrent}
                onChange={(v) => setEntryDraft((d) => ({ ...d, endDate: v }))}
              />
            </div>

            <label className="flex items-center gap-2 text-[13px] text-ink">
              <Checkbox
                checked={entryDraft.isCurrent}
                disabled={pending}
                onCheckedChange={(checked) =>
                  setEntryDraft((d) => ({
                    ...d,
                    isCurrent: checked === true,
                    endDate: checked === true ? "" : d.endDate,
                  }))
                }
              />
              {t("isCurrent")}
            </label>

            <div className="space-y-1.5">
              <Label htmlFor="entry-desc">{t("description")}</Label>
              <Textarea
                id="entry-desc"
                rows={3}
                value={entryDraft.description}
                disabled={pending}
                onChange={(e) =>
                  setEntryDraft((d) => ({
                    ...d,
                    description: e.target.value,
                  }))
                }
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                disabled={pending}
                onClick={cancelEntryForm}
              >
                {tc("cancel")}
              </Button>
              <Button type="button" disabled={pending} onClick={saveEntry}>
                {editingId ? t("updateEntry") : t("addEntry")}
              </Button>
            </div>
          </div>
        ) : null}

        {sorted.length === 0 && !showEntryForm ? (
          <p className="py-6 text-center text-[13px] text-muted-foreground">
            {t("emptyEntries")}
          </p>
        ) : (
          <ul className="divide-y divide-border/80">
            {sorted.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-[3px] border border-border bg-raised/40 px-1.5 py-0.5 text-[10px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                      {ENTRY_TYPES.includes(entry.type as ResumeEntryType)
                        ? t(`type_${entry.type as ResumeEntryType}`)
                        : entry.type}
                    </span>
                    <p className="text-[14px] font-medium text-ink">
                      {entry.title}
                    </p>
                  </div>
                  {(entry.organization || entry.location) && (
                    <p className="mt-0.5 text-[13px] text-muted-foreground">
                      {[entry.organization, entry.location]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                  {formatRange(entry, locale, t("current")) ? (
                    <p className="mt-0.5 data-num text-[12px] text-faint">
                      {formatRange(entry, locale, t("current"))}
                    </p>
                  ) : null}
                  {entry.description ? (
                    <p className="mt-1.5 line-clamp-2 text-[13px] text-muted-foreground">
                      {entry.description}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={pending}
                    aria-label={t("editEntry")}
                    onClick={() => openEdit(entry)}
                  >
                    <Pencil className="size-3.5" aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={pending}
                    className="text-destructive hover:bg-destructive/5"
                    aria-label={t("deleteEntry")}
                    onClick={() => removeEntry(entry.id)}
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  disabled,
  type = "text",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  type?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={type}
        className={type === "date" ? "data-num" : undefined}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
