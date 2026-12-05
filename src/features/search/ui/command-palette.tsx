"use client";

import {
  formatForDisplay,
  useAppHotkeys,
} from "@tanstack/react-hotkeys";
import { useLocale, useTranslations } from "next-intl";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { markPaidAction } from "@/features/invoices/api/invoices";
import { searchGlobal } from "@/features/search/api/search";
import { useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import type { InvoiceStatus, SearchHit } from "@/shared/api/types";
import { formatMoney } from "@/shared/lib/format";
import { actionErrorMessage } from "@/shared/lib/action-utils";
import { FileText, Search, Users, Wallet } from "@/shared/icons";
import { toast } from "@/shared/toast";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/shared/ui/dialog";
import { StatusBadge } from "@/shared/ui/status-badge";
import { cn } from "@/shared/lib/utils";

type PaletteContextValue = {
  toggle: () => void;
};

const PaletteContext = createContext<PaletteContextValue | null>(null);

export function useCommandPalette() {
  const value = useContext(PaletteContext);
  if (!value) {
    throw new Error("Command palette is not mounted");
  }
  return value;
}

type ActionRow = {
  kind: "action";
  id: string;
  label: string;
  hint: string;
  href: string;
};

type HitRow = {
  kind: "hit";
  hit: SearchHit;
};

type Row = ActionRow | HitRow;

function hitHref(hit: SearchHit) {
  const type = hit.type.toLowerCase();
  if (type === "customer") return `/customers/${hit.id}`;
  if (type === "note") return `/notes/${hit.id}`;
  if (type === "service") return "/services";
  return `/invoices/${hit.id}`;
}

function canMarkPaid(hit: SearchHit) {
  const type = hit.type.toLowerCase();
  return (
    type === "invoice" &&
    (hit.status === "Issued" || hit.status === "Overdue")
  );
}

export function CommandPaletteRoot({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const value = useMemo(
    () => ({
      toggle: () => setOpen((current) => !current),
    }),
    [],
  );

  return (
    <PaletteContext.Provider value={value}>
      {children}
      {open ? <CommandPaletteDialog onClose={() => setOpen(false)} /> : null}
    </PaletteContext.Provider>
  );
}

function CommandPaletteDialog({ onClose }: { onClose: () => void }) {
  const t = useTranslations("Search");
  const tn = useTranslations("Nav");
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const hotkeys = useAppHotkeys();
  const shortcut = hotkeys["nav.search"].hotkey
    ? formatForDisplay(hotkeys["nav.search"].hotkey)
    : "⌘K";

  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{ q: string; hits: SearchHit[] }>({
    q: "",
    hits: [],
  });
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const trimmed = query.trim();
  const hits = useMemo(
    () => (result.q === trimmed && trimmed.length >= 2 ? result.hits : []),
    [result, trimmed],
  );

  const actions = useMemo<ActionRow[]>(
    () => [
      {
        kind: "action",
        id: "new-invoice",
        label: t("newInvoice"),
        hint: tn("invoices"),
        href: "/invoices/new",
      },
      {
        kind: "action",
        id: "invoices",
        label: tn("invoices"),
        hint: t("goTo"),
        href: "/invoices",
      },
      {
        kind: "action",
        id: "customers",
        label: tn("customers"),
        hint: t("goTo"),
        href: "/customers",
      },
      {
        kind: "action",
        id: "payments",
        label: tn("payments"),
        hint: t("goTo"),
        href: "/payments/import",
      },
      {
        kind: "action",
        id: "search-page",
        label: t("openPage"),
        hint: tn("search"),
        href: "/search",
      },
    ],
    [t, tn],
  );

  const filteredActions = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return actions;
    return actions.filter((action) =>
      `${action.label} ${action.hint}`.toLowerCase().includes(needle),
    );
  }, [actions, query]);

  const rows = useMemo<Row[]>(() => {
    const hitRows: HitRow[] = hits.map((hit) => ({ kind: "hit", hit }));
    return [...filteredActions, ...hitRows];
  }, [filteredActions, hits]);

  useEffect(() => {
    if (trimmed.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      setLoading(true);
      searchGlobal({ q: trimmed, limit: 8 })
        .then((found) => {
          if (!cancelled) setResult({ q: trimmed, hits: found.hits });
        })
        .catch(() => {
          if (!cancelled) setResult({ q: trimmed, hits: [] });
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 160);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmed]);

  function go(href: string) {
    onClose();
    router.push(href);
  }

  function run(row: Row | undefined) {
    if (!row) return;
    if (row.kind === "action") {
      go(row.href);
      return;
    }
    go(hitHref(row.hit));
  }

  async function markPaid(hit: SearchHit) {
    setPendingId(hit.id);
    const result = await markPaidAction({ id: hit.id });
    setPendingId(null);
    if (!result?.data) {
      toast.error(actionErrorMessage(result ?? {}) ?? t("markPaidFailed"));
      return;
    }
    toast.success(t("markedPaid", { number: hit.number ?? hit.title }));
    onClose();
    router.refresh();
  }

  const safeActive = rows.length === 0 ? 0 : Math.min(active, rows.length - 1);

  return (
    <Dialog open onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent
        showCloseButton={false}
        aria-label={t("paletteLabel")}
        className="top-[11vh] max-h-[min(72vh,34rem)] translate-y-0 gap-0 overflow-hidden rounded-[3px] border border-ink/15 bg-surface p-0 shadow-[6px_6px_0_0_var(--rule)] ring-0 sm:max-w-[34rem]"
      >
        <DialogTitle className="sr-only">{t("paletteLabel")}</DialogTitle>
        <div className="h-[3px] bg-ink" aria-hidden />
        <label className="flex items-center gap-2 border-b border-rule px-3">
          <Search className="size-4 shrink-0 text-faint" aria-hidden />
          <input
            value={query}
            onChange={(event) => {
              const next = event.target.value;
              setQuery(next);
              setActive(0);
              setLoading(next.trim().length >= 2);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive((index) =>
                  Math.min(index + 1, Math.max(rows.length - 1, 0)),
                );
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((index) => Math.max(index - 1, 0));
              } else if (event.key === "Enter") {
                event.preventDefault();
                run(rows[safeActive]);
              }
            }}
            placeholder={t("palettePlaceholder")}
            autoFocus
            autoComplete="off"
            spellCheck={false}
            role="combobox"
            aria-expanded
            aria-controls="command-palette-list"
            aria-activedescendant={
              rows[safeActive] ? `palette-row-${safeActive}` : undefined
            }
            className="h-12 min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-faint"
          />
          <kbd className="hidden shrink-0 border border-rule px-1.5 py-0.5 font-mono text-[10px] tracking-wide text-faint sm:inline">
            {shortcut}
          </kbd>
        </label>

        <ul
          id="command-palette-list"
          role="listbox"
          aria-label={t("paletteLabel")}
          className="max-h-[min(56vh,26rem)] overflow-y-auto py-1"
        >
          {filteredActions.length > 0 ? (
            <li className="px-3 pt-2 pb-1 text-[10px] font-medium tracking-[0.16em] text-faint uppercase">
              {t("actions")}
            </li>
          ) : null}
          {filteredActions.map((action) => {
            const index = rows.indexOf(action);
            return (
              <PaletteButton
                key={action.id}
                id={`palette-row-${index}`}
                active={index === safeActive}
                onMouseEnter={() => setActive(index)}
                onClick={() => run(action)}
              >
                <ActionGlyph id={action.id} />
                <span className="min-w-0 flex-1 truncate text-left text-[14px] text-ink">
                  {action.label}
                </span>
                <span className="shrink-0 text-[11px] text-faint">{action.hint}</span>
              </PaletteButton>
            );
          })}

          {query.trim().length >= 2 ? (
            <li className="px-3 pt-3 pb-1 text-[10px] font-medium tracking-[0.16em] text-faint uppercase">
              {loading ? t("loading") : t("results")}
            </li>
          ) : null}
          {hits.map((hit) => {
            const row: HitRow = { kind: "hit", hit };
            const index = rows.findIndex(
              (candidate) => candidate.kind === "hit" && candidate.hit.id === hit.id,
            );
            const meta = [hit.subtitle, hit.number, hit.ico]
              .filter(Boolean)
              .join(" · ");
            return (
              <li key={`${hit.type}-${hit.id}`} className="px-1">
                <div
                  id={`palette-row-${index}`}
                  role="option"
                  aria-selected={index === safeActive}
                  className={cn(
                    "flex items-center gap-2 rounded-[3px] px-2 py-2",
                    index === safeActive ? "bg-active" : "hover:bg-raised/80",
                  )}
                  onMouseEnter={() => setActive(index)}
                >
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    onClick={() => run(row)}
                  >
                    <span className="stamp shrink-0" aria-hidden>
                      {hit.type.toLowerCase() === "customer" ? "Z" : "F"}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-[14px] text-ink">{hit.title}</span>
                        {hit.status ? (
                          <StatusBadge status={hit.status as InvoiceStatus} />
                        ) : null}
                      </span>
                      {meta ? (
                        <span className="mt-0.5 block truncate text-[12px] text-muted-foreground">
                          {meta}
                        </span>
                      ) : null}
                    </span>
                    {hit.amount != null ? (
                      <span className="data-num shrink-0 text-[13px] text-ink">
                        {formatMoney(hit.amount, hit.currency ?? "EUR", locale)}
                      </span>
                    ) : null}
                  </button>
                  {canMarkPaid(hit) ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 shrink-0 px-2 text-[11px]"
                      disabled={pendingId === hit.id}
                      onClick={() => void markPaid(hit)}
                    >
                      {t("markPaid")}
                    </Button>
                  ) : null}
                </div>
              </li>
            );
          })}
          {query.trim().length >= 2 && !loading && hits.length === 0 ? (
            <li className="px-3 py-4 text-[13px] text-muted-foreground">{t("noHits")}</li>
          ) : null}
        </ul>
        <div className="flex items-center justify-between border-t border-rule px-3 py-1.5 text-[10px] tracking-wide text-faint uppercase">
          <span>{t("hintNavigate")}</span>
          <span>{t("hintRun")}</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function PaletteButton({
  id,
  active,
  onClick,
  onMouseEnter,
  children,
}: {
  id: string;
  active: boolean;
  onClick: () => void;
  onMouseEnter: () => void;
  children: ReactNode;
}) {
  return (
    <li className="px-1">
      <button
        id={id}
        type="button"
        role="option"
        aria-selected={active}
        onMouseEnter={onMouseEnter}
        onClick={onClick}
        className={cn(
          "flex w-full items-center gap-2 rounded-[3px] px-2 py-2 text-left",
          active ? "bg-active" : "hover:bg-raised/80",
        )}
      >
        {children}
      </button>
    </li>
  );
}

function ActionGlyph({ id }: { id: string }) {
  const className = "size-3.5 shrink-0 text-muted-foreground";
  if (id === "customers") return <Users className={className} aria-hidden />;
  if (id === "payments") return <Wallet className={className} aria-hidden />;
  if (id === "search-page") return <Search className={className} aria-hidden />;
  return <FileText className={className} aria-hidden />;
}
