export const DASHBOARD_WIDGET_IDS = [
  "today",
  "cashflow",
  "aging",
  "statusChart",
  "customers",
  "vat",
  "statusBuckets",
  "upcoming",
  "recent",
] as const;

export type DashboardWidgetId = (typeof DASHBOARD_WIDGET_IDS)[number];

export const DEFAULT_DASHBOARD_WIDGET_ORDER: DashboardWidgetId[] = [
  ...DASHBOARD_WIDGET_IDS,
];

/** Widgets that span the full grid width on large screens. */
export const DASHBOARD_WIDGET_SPAN2: ReadonlySet<DashboardWidgetId> = new Set([
  "recent",
]);

export function isDashboardWidgetId(value: unknown): value is DashboardWidgetId {
  return (
    typeof value === "string" &&
    (DASHBOARD_WIDGET_IDS as readonly string[]).includes(value)
  );
}

export function normalizeDashboardWidgetOrder(
  value: unknown,
): DashboardWidgetId[] {
  const seen = new Set<DashboardWidgetId>();
  const next: DashboardWidgetId[] = [];

  if (Array.isArray(value)) {
    for (const item of value) {
      if (!isDashboardWidgetId(item) || seen.has(item)) continue;
      seen.add(item);
      next.push(item);
    }
  }

  for (const id of DEFAULT_DASHBOARD_WIDGET_ORDER) {
    if (seen.has(id)) continue;
    next.push(id);
  }

  return next;
}

export function moveDashboardWidget(
  order: DashboardWidgetId[],
  from: DashboardWidgetId,
  to: DashboardWidgetId,
): DashboardWidgetId[] | null {
  if (from === to) return null;
  const fromIndex = order.indexOf(from);
  const toIndex = order.indexOf(to);
  if (fromIndex < 0 || toIndex < 0) return null;
  const next = [...order];
  next.splice(fromIndex, 1);
  next.splice(toIndex, 0, from);
  return next;
}

export function isDefaultDashboardWidgetOrder(order: DashboardWidgetId[]) {
  if (order.length !== DEFAULT_DASHBOARD_WIDGET_ORDER.length) return false;
  return order.every((id, i) => id === DEFAULT_DASHBOARD_WIDGET_ORDER[i]);
}
