"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "fakturio-landing-christmas";

/** Advent through Epiphany (1 Dec – 6 Jan). */
export function isChristmasSeason(date = new Date()) {
  const month = date.getMonth();
  const day = date.getDate();
  return month === 11 || (month === 0 && day <= 6);
}

function readStored(): boolean | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === "on") return true;
    if (raw === "off") return false;
  } catch {
    /* private mode */
  }
  return null;
}

function writeStored(enabled: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off");
  } catch {
    /* private mode */
  }
}

export function useChristmasMode() {
  const [enabled, setEnabled] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const stored = readStored();
    setEnabled(stored ?? isChristmasSeason());
    setMounted(true);
  }, []);

  const toggle = useCallback(() => {
    setEnabled((prev) => {
      const next = !prev;
      writeStored(next);
      return next;
    });
  }, []);

  return { enabled, toggle, mounted };
}
