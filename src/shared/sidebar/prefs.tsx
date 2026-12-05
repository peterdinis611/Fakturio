"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  DEFAULT_SIDEBAR_LAYOUT,
  isPinnedNavKey,
  moveNavKey,
  type NavItemKey,
  type SidebarLayout,
} from "@/shared/sidebar/layout";
import {
  getSidebarLayout,
  setSidebarLayout,
  subscribeSidebarLayout,
} from "@/shared/sidebar/storage";

type SidebarPrefs = {
  layout: SidebarLayout;
  reorder: (from: NavItemKey, to: NavItemKey) => void;
  toggleHidden: (key: NavItemKey) => void;
  reset: () => void;
};

const SidebarPrefsContext = createContext<SidebarPrefs | null>(null);

export function SidebarPrefsProvider({
  userId,
  children,
}: {
  userId: string;
  children: ReactNode;
}) {
  const getSnapshot = useCallback(() => getSidebarLayout(userId), [userId]);
  const layout = useSyncExternalStore(
    subscribeSidebarLayout,
    getSnapshot,
    () => DEFAULT_SIDEBAR_LAYOUT,
  );

  const reorder = useCallback((from: NavItemKey, to: NavItemKey) => {
    const current = getSidebarLayout(userId);
    const order = moveNavKey(current.order, from, to);
    if (!order) return;
    setSidebarLayout(userId, { order, hidden: current.hidden });
  }, [userId]);

  const toggleHidden = useCallback((key: NavItemKey) => {
    if (isPinnedNavKey(key)) return;
    const current = getSidebarLayout(userId);
    const hidden = current.hidden.includes(key)
      ? current.hidden.filter((item) => item !== key)
      : [...current.hidden, key];
    setSidebarLayout(userId, { order: current.order, hidden });
  }, [userId]);

  const reset = useCallback(() => {
    setSidebarLayout(userId, DEFAULT_SIDEBAR_LAYOUT);
  }, [userId]);

  const api = useMemo<SidebarPrefs>(
    () => ({ layout, reorder, toggleHidden, reset }),
    [layout, reorder, toggleHidden, reset],
  );

  return (
    <SidebarPrefsContext.Provider value={api}>
      {children}
    </SidebarPrefsContext.Provider>
  );
}

export function useSidebarPrefs() {
  const value = useContext(SidebarPrefsContext);
  if (!value) {
    throw new Error("useSidebarPrefs must be used within SidebarPrefsProvider");
  }
  return value;
}
