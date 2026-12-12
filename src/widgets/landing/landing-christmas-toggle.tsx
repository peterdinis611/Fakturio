"use client";

import { motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { Snowflake } from "@/shared/icons";

type Props = {
  enabled: boolean;
  mounted: boolean;
  onToggle: () => void;
};

export function LandingChristmasToggle({ enabled, mounted, onToggle }: Props) {
  const t = useTranslations("Landing");
  const reduce = useReducedMotion();

  return (
    <button
      type="button"
      className={`landing-theme-toggle landing-xmas-toggle${enabled ? " is-on" : ""}`}
      onClick={onToggle}
      aria-pressed={mounted ? enabled : undefined}
      aria-label={enabled ? t("christmasDisable") : t("christmasEnable")}
      title={enabled ? t("christmasOn") : t("christmasOff")}
    >
      {mounted ? (
        <motion.span
          key={enabled ? "xmas-on" : "xmas-off"}
          initial={reduce ? false : { opacity: 0, rotate: -30, scale: 0.7 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="landing-theme-toggle-icon"
        >
          <Snowflake className="size-4" strokeWidth={1.75} />
        </motion.span>
      ) : (
        <span className="landing-theme-toggle-icon" aria-hidden />
      )}
    </button>
  );
}
