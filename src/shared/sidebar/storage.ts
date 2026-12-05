import {
  DEFAULT_SIDEBAR_LAYOUT,
  normalizeSidebarLayout,
  type SidebarLayout,
} from "@/shared/sidebar/layout";

const PREFIX = "fakturio.sidebar.v1.";
const EVENT = "fakturio-sidebar";

type Cache = {
  userId: string;
  raw: string | null;
  layout: SidebarLayout;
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

export function getSidebarLayout(userId: string): SidebarLayout {
  if (typeof window === "undefined") return DEFAULT_SIDEBAR_LAYOUT;
  const raw = readRaw(userId);
  if (cache && cache.userId === userId && cache.raw === raw) return cache.layout;

  let layout = DEFAULT_SIDEBAR_LAYOUT;
  if (raw) {
    try {
      layout = normalizeSidebarLayout(JSON.parse(raw) as unknown);
    } catch {
      layout = DEFAULT_SIDEBAR_LAYOUT;
    }
  }
  cache = { userId, raw, layout };
  return layout;
}

export function setSidebarLayout(userId: string, layout: SidebarLayout) {
  if (typeof window === "undefined") return;
  const normalized = normalizeSidebarLayout(layout);
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(normalized));
  } catch {
    // Quota / private mode — keep the change for this session.
  }
  cache = { userId, raw: readRaw(userId), layout: normalized };
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeSidebarLayout(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => onStoreChange();
  window.addEventListener("storage", handler);
  window.addEventListener(EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(EVENT, handler);
  };
}
