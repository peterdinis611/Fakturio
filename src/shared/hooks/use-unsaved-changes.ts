"use client";

import { useEffect, useRef } from "react";

/**
 * Warns before leaving a dirty form: tab close, and in-app link clicks.
 * Call `allowLeave` before a successful programmatic navigation.
 */
export function useUnsavedChanges(when: boolean, message: string) {
  const bypass = useRef(false);
  const whenRef = useRef(when);
  const messageRef = useRef(message);
  whenRef.current = when;
  messageRef.current = message;

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!whenRef.current || bypass.current) return;
      event.preventDefault();
      event.returnValue = messageRef.current;
    };

    const onClick = (event: MouseEvent) => {
      if (!whenRef.current || bypass.current) return;
      if (event.defaultPrevented) return;
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a");
      if (!anchor) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:")
      ) {
        return;
      }
      const next = new URL(anchor.href, window.location.href);
      if (next.origin !== window.location.origin) return;
      if (
        next.pathname === window.location.pathname &&
        next.search === window.location.search
      ) {
        return;
      }
      if (window.confirm(messageRef.current)) {
        bypass.current = true;
        return;
      }
      event.preventDefault();
      event.stopPropagation();
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  return {
    allowLeave() {
      bypass.current = true;
    },
  };
}
