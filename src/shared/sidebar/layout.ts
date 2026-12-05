/** Stable ids for the app sidebar. Order here is the factory default. */
export const NAV_ITEM_KEYS = [
  "dashboard",
  "admin",
  "invoices",
  "expenses",
  "customers",
  "payments",
  "services",
  "recurring",
  "reminders",
  "reports",
  "notes",
  "logs",
  "search",
  "profile",
  "settings",
] as const;

/** Daily invoicing. Rendered above the collapsible group. */
export const WORK_NAV_KEYS = [
  "dashboard",
  "admin",
  "invoices",
  "expenses",
  "customers",
  "payments",
] as const;

/** Secondary tools. Settings stays pinned outside this group. */
export const MORE_NAV_KEYS = [
  "services",
  "recurring",
  "reminders",
  "reports",
  "notes",
  "logs",
  "search",
  "profile",
] as const;

export type NavItemKey = (typeof NAV_ITEM_KEYS)[number];

/** Always reachable, so the menu can be edited back. */
export const PINNED_NAV_KEYS = ["dashboard", "settings"] as const;

const NAV_KEY_SET = new Set<string>(NAV_ITEM_KEYS);
const PINNED_SET = new Set<string>(PINNED_NAV_KEYS);

export type SidebarLayout = {
  order: NavItemKey[];
  hidden: NavItemKey[];
};

export const DEFAULT_SIDEBAR_LAYOUT: SidebarLayout = {
  order: [...NAV_ITEM_KEYS],
  hidden: [],
};

export function isPinnedNavKey(key: NavItemKey) {
  return PINNED_SET.has(key);
}

export function isNavItemKey(value: unknown): value is NavItemKey {
  return typeof value === "string" && NAV_KEY_SET.has(value);
}

export function isDefaultSidebarLayout(layout: SidebarLayout) {
  return (
    layout.hidden.length === 0 &&
    layout.order.length === NAV_ITEM_KEYS.length &&
    layout.order.every((key, index) => key === NAV_ITEM_KEYS[index])
  );
}

/** Drop unknown ids, keep saved order, splice in any new keys at their default slot. */
export function normalizeSidebarLayout(input: unknown): SidebarLayout {
  const rawOrder =
    input &&
    typeof input === "object" &&
    Array.isArray((input as { order?: unknown }).order)
      ? (input as { order: unknown[] }).order
      : [];

  const order: NavItemKey[] = [];
  const seen = new Set<NavItemKey>();
  for (const key of rawOrder) {
    if (!isNavItemKey(key) || seen.has(key)) continue;
    order.push(key);
    seen.add(key);
  }

  for (const key of NAV_ITEM_KEYS) {
    if (seen.has(key)) continue;
    const defaultIndex = NAV_ITEM_KEYS.indexOf(key);
    let insertAt = order.length;
    let placed = false;
    for (let i = defaultIndex - 1; i >= 0; i--) {
      const at = order.indexOf(NAV_ITEM_KEYS[i]);
      if (at >= 0) {
        insertAt = at + 1;
        placed = true;
        break;
      }
    }
    if (!placed) {
      for (let i = defaultIndex + 1; i < NAV_ITEM_KEYS.length; i++) {
        const at = order.indexOf(NAV_ITEM_KEYS[i]);
        if (at >= 0) {
          insertAt = at;
          break;
        }
      }
    }
    order.splice(insertAt, 0, key);
    seen.add(key);
  }

  const rawHidden =
    input &&
    typeof input === "object" &&
    Array.isArray((input as { hidden?: unknown }).hidden)
      ? (input as { hidden: unknown[] }).hidden
      : [];

  const hidden: NavItemKey[] = [];
  const hiddenSeen = new Set<NavItemKey>();
  for (const key of rawHidden) {
    if (!isNavItemKey(key) || isPinnedNavKey(key) || hiddenSeen.has(key)) {
      continue;
    }
    hidden.push(key);
    hiddenSeen.add(key);
  }

  const layout = { order, hidden };
  return isDefaultSidebarLayout(layout) ? DEFAULT_SIDEBAR_LAYOUT : layout;
}

export function moveNavKey(
  order: readonly NavItemKey[],
  fromKey: NavItemKey,
  toKey: NavItemKey,
): NavItemKey[] | null {
  const from = order.indexOf(fromKey);
  const to = order.indexOf(toKey);
  if (from < 0 || to < 0 || from === to) return null;
  const next = order.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function editableNavKeys(layout: SidebarLayout, isAdmin: boolean) {
  return layout.order.filter((key) => isAdmin || key !== "admin");
}

export function visibleNavKeys(layout: SidebarLayout, isAdmin: boolean) {
  const hidden = new Set(layout.hidden);
  return layout.order.filter((key) => {
    if (key === "admin" && !isAdmin) return false;
    return !hidden.has(key);
  });
}

const WORK_SET = new Set<string>(WORK_NAV_KEYS);
const MORE_SET = new Set<string>(MORE_NAV_KEYS);

/** Split a visible key list into the two sidebar groups, keeping saved order. */
export function groupVisibleNav(keys: readonly NavItemKey[]) {
  const work: NavItemKey[] = [];
  const more: NavItemKey[] = [];
  const pinned: NavItemKey[] = [];
  for (const key of keys) {
    if (key === "settings") pinned.push(key);
    else if (WORK_SET.has(key)) work.push(key);
    else if (MORE_SET.has(key)) more.push(key);
    else work.push(key);
  }
  return { work, more, pinned };
}
