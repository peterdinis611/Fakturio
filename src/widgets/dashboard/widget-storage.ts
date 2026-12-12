import {
  DEFAULT_DASHBOARD_WIDGET_ORDER,
  normalizeDashboardWidgetOrder,
  type DashboardWidgetId,
} from "@/widgets/dashboard/layout";

const PREFIX = "fakturio.dashboard.widgets.v1.";
const EVENT = "fakturio-dashboard-widgets";

type Cache = {
  userId: string;
  raw: string | null;
  order: DashboardWidgetId[];
};

let cache: Cache | null = null;

function storageKey(userId: string) {
  return `${PREFIX}${userId}`;
}

function readRaw(userId: string) {
  try {
    return localStorage.getItem(storageKey(userId));
  } catch {
    return null;
  }
}

export function getDashboardWidgetOrder(userId: string): DashboardWidgetId[] {
  if (typeof window === "undefined") return DEFAULT_DASHBOARD_WIDGET_ORDER;
  const raw = readRaw(userId);
  if (cache && cache.userId === userId && cache.raw === raw) return cache.order;

  let order = DEFAULT_DASHBOARD_WIDGET_ORDER;
  if (raw) {
    try {
      order = normalizeDashboardWidgetOrder(JSON.parse(raw) as unknown);
    } catch {
      order = DEFAULT_DASHBOARD_WIDGET_ORDER;
    }
  }
  cache = { userId, raw, order };
  return order;
}

export function setDashboardWidgetOrder(
  userId: string,
  order: DashboardWidgetId[],
) {
  if (typeof window === "undefined") return;
  const normalized = normalizeDashboardWidgetOrder(order);
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(normalized));
  } catch {
    // Quota / private mode — keep the change for this session.
  }
  cache = { userId, raw: readRaw(userId), order: normalized };
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeDashboardWidgetOrder(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => onStoreChange();
  window.addEventListener("storage", handler);
  window.addEventListener(EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(EVENT, handler);
  };
}
