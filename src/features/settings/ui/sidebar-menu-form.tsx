"use client";

import { motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { DndProvider, useDrag, useDrop } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { NAV_CATALOG } from "@/shared/sidebar/nav-catalog";
import {
  editableNavKeys,
  groupVisibleNav,
  isDefaultSidebarLayout,
  isPinnedNavKey,
  type NavItemKey,
} from "@/shared/sidebar/layout";
import { useSidebarPrefs } from "@/shared/sidebar/prefs";
import { ChevronDown, ChevronUp, Eye, EyeOff, GripVertical, RotateCcw } from "@/shared/icons";
import { Button } from "@/shared/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { cn } from "@/shared/lib/utils";

const DND_TYPE = "fakturio/sidebar-nav";

type DragItem = {
  key: NavItemKey;
  index: number;
  group: "work" | "more";
};

function lineNo(index: number) {
  return String(index + 1).padStart(2, "0");
}

function MenuRow({
  navKey,
  index,
  group,
  label,
  hidden,
  pinned,
  previous,
  next,
  onReorder,
  onToggle,
}: {
  navKey: NavItemKey;
  index: number;
  group: "work" | "more";
  label: string;
  hidden: boolean;
  pinned: boolean;
  previous: NavItemKey | null;
  next: NavItemKey | null;
  onReorder: (from: NavItemKey, to: NavItemKey) => void;
  onToggle: (key: NavItemKey) => void;
}) {
  const t = useTranslations("Settings");
  const reduce = useReducedMotion();
  const rowRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const Icon = NAV_CATALOG[navKey].icon;

  const [{ isDragging }, drag, preview] = useDrag<
    DragItem,
    void,
    { isDragging: boolean }
  >(
    () => ({
      type: DND_TYPE,
      item: () => ({ key: navKey, index, group }),
      collect: (monitor) => ({ isDragging: monitor.isDragging() }),
    }),
    [navKey, index, group],
  );

  const [, drop] = useDrop<DragItem>(
    () => ({
      accept: DND_TYPE,
      hover(item, monitor) {
        if (item.group !== group || !rowRef.current || item.index === index) return;
        const rect = rowRef.current.getBoundingClientRect();
        const midY = (rect.bottom - rect.top) / 2;
        const offset = monitor.getClientOffset();
        if (!offset) return;
        const hoverY = offset.y - rect.top;
        if (item.index < index && hoverY < midY) return;
        if (item.index > index && hoverY > midY) return;
        onReorder(item.key, navKey);
        item.index = index;
      },
    }),
    [index, navKey, group, onReorder],
  );

  drag(handleRef);
  preview(rowRef);
  drop(rowRef);

  function nudge(target: NavItemKey | null) {
    if (!target) return;
    onReorder(navKey, target);
  }

  return (
    <motion.div
      ref={rowRef}
      initial={reduce ? false : { y: 5 }}
      animate={{ y: 0 }}
      transition={{
        duration: 0.32,
        delay: Math.min(index, 10) * 0.03,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={cn(
        "group/row relative grid grid-cols-[2.25rem_1.75rem_minmax(0,1fr)_auto] items-center gap-1 border-b border-rule px-1 py-1 last:border-b-0",
        hidden ? "bg-ground/70 text-muted-foreground" : "bg-surface text-ink",
        isDragging && "z-10 opacity-45 shadow-[0_10px_28px_-16px_rgba(18,21,26,0.55)]",
      )}
    >
      <span
        className={cn(
          "text-center font-mono text-[11px] tabular-nums",
          hidden ? "text-muted-foreground/70" : "text-muted-foreground",
        )}
        aria-hidden
      >
        {lineNo(index)}
      </span>

      <div
        ref={handleRef}
        role="button"
        tabIndex={0}
        aria-label={t("sidebarDrag", { name: label })}
        aria-keyshortcuts="ArrowUp ArrowDown"
        aria-grabbed={isDragging}
        onKeyDown={(event) => {
          if (event.key === "ArrowUp") {
            event.preventDefault();
            nudge(previous);
          } else if (event.key === "ArrowDown") {
            event.preventDefault();
            nudge(next);
          }
        }}
        className="grid size-7 cursor-grab place-items-center rounded-[4px] text-muted-foreground outline-none hover:bg-raised hover:text-ink focus-visible:ring-2 focus-visible:ring-ink/20 active:cursor-grabbing"
      >
        <GripVertical className="size-3.5" strokeWidth={1.75} />
      </div>

      <div className="flex min-w-0 items-center gap-2 pr-2">
        <Icon className="size-4 shrink-0 opacity-70" strokeWidth={1.5} aria-hidden />
        <span
          className={cn(
            "truncate text-[13px]",
            hidden ? "text-muted-foreground" : "font-medium text-ink",
          )}
        >
          {label}
        </span>
        {hidden ? (
          <span className="shrink-0 text-[10px] tracking-[0.12em] text-muted-foreground uppercase">
            {t("sidebarHidden")}
          </span>
        ) : null}
      </div>

      <div className="flex items-center gap-0.5 pr-0.5">
        <div className="flex [@media(pointer:fine)]:opacity-0 [@media(pointer:fine)]:group-focus-within/row:opacity-100 [@media(pointer:fine)]:group-hover/row:opacity-100">
          <button
            type="button"
            className="grid size-7 place-items-center rounded-[3px] text-muted-foreground hover:bg-raised hover:text-ink disabled:pointer-events-none disabled:opacity-30"
            aria-label={t("sidebarMoveUp", { name: label })}
            disabled={!previous}
            onClick={() => nudge(previous)}
          >
            <ChevronUp className="size-3.5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            className="grid size-7 place-items-center rounded-[3px] text-muted-foreground hover:bg-raised hover:text-ink disabled:pointer-events-none disabled:opacity-30"
            aria-label={t("sidebarMoveDown", { name: label })}
            disabled={!next}
            onClick={() => nudge(next)}
          >
            <ChevronDown className="size-3.5" strokeWidth={1.75} />
          </button>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={pinned}
          aria-pressed={pinned ? undefined : hidden}
          aria-label={
            pinned
              ? t("sidebarPinned")
              : hidden
                ? t("sidebarShow", { name: label })
                : t("sidebarHide", { name: label })
          }
          title={pinned ? t("sidebarPinned") : undefined}
          onClick={() => onToggle(navKey)}
        >
          {hidden ? (
            <EyeOff className="size-3.5" />
          ) : (
            <Eye className="size-3.5" />
          )}
        </Button>
      </div>
    </motion.div>
  );
}

export function SidebarMenuCard({ isAdmin = false }: { isAdmin?: boolean }) {
  const t = useTranslations("Settings");
  const tNav = useTranslations("Nav");
  const { layout, reorder, toggleHidden, reset } = useSidebarPrefs();
  const items = editableNavKeys(layout, isAdmin);
  const grouped = groupVisibleNav(items);
  const hidden = new Set(layout.hidden);
  const sections = [
    { id: "work" as const, title: tNav("groupWork"), keys: grouped.work },
    { id: "more" as const, title: tNav("groupMore"), keys: grouped.more },
  ];

  function labelFor(key: NavItemKey) {
    return tNav.has(key) ? tNav(key) : key;
  }

  return (
    <Card size="sm" className="mt-4 rounded-[6px] bg-surface ring-border">
      <CardHeader className="border-b border-rule pb-3">
        <CardTitle className="text-[15px]">{t("sidebarMenu")}</CardTitle>
        <CardDescription>
          {t("sidebarMenuDescription", {
            work: tNav("groupWork"),
            more: tNav("groupMore"),
            dashboard: tNav("dashboard"),
            settings: tNav("settings"),
          })}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        <DndProvider backend={HTML5Backend}>
          <div className="space-y-4" role="group" aria-label={t("sidebarMenuAria")}>
            {sections.map((section) => (
              <section key={section.id}>
                <h3 className="mb-1.5 px-1 text-[10px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
                  {section.title}
                </h3>
                <div
                  role="list"
                  aria-label={section.title}
                  className="overflow-hidden rounded-[6px] border border-border"
                >
                  {section.keys.map((key, index) => (
                    <div key={key} role="listitem">
                      <MenuRow
                        navKey={key}
                        index={index}
                        group={section.id}
                        label={labelFor(key)}
                        hidden={hidden.has(key)}
                        pinned={isPinnedNavKey(key)}
                        previous={index > 0 ? section.keys[index - 1] : null}
                        next={
                          index < section.keys.length - 1
                            ? section.keys[index + 1]
                            : null
                        }
                        onReorder={reorder}
                        onToggle={toggleHidden}
                      />
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </DndProvider>
        {grouped.pinned.map((key) => {
          const Icon = NAV_CATALOG[key].icon;
          return (
            <div
              key={key}
              className="mt-4 flex items-center gap-2 border-t border-rule pt-3 text-[13px] text-ink"
            >
              <Icon className="size-4 opacity-70" strokeWidth={1.5} aria-hidden />
              <span className="font-medium">{labelFor(key)}</span>
              <span className="text-[10px] tracking-[0.12em] text-muted-foreground uppercase">
                {t("sidebarPinned")}
              </span>
            </div>
          );
        })}
        <div className="mt-3 flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isDefaultSidebarLayout(layout)}
            onClick={reset}
          >
            <RotateCcw className="size-3.5" />
            {t("sidebarReset")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
