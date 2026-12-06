"use client";

import { useCallback, useRef, useTransition } from "react";
import { toast } from "@/shared/toast";

const BUSY_TOAST =
  "Počkaj — predchádzajúca požiadavka ešte beží.";

/**
 * useTransition + sync busy guard so rapid double-clicks toast instead of
 * firing a second request before React disables the button.
 */
export function useBusyTransition(busyMessage = BUSY_TOAST) {
  const [pending, startTransition] = useTransition();
  const busyRef = useRef(false);

  const run = useCallback(
    (fn: () => void | Promise<void>) => {
      if (busyRef.current || pending) {
        toast.info(busyMessage);
        return false;
      }

      busyRef.current = true;
      startTransition(async () => {
        try {
          await fn();
        } finally {
          busyRef.current = false;
        }
      });
      return true;
    },
    [busyMessage, pending, startTransition],
  );

  return { pending, run } as const;
}
