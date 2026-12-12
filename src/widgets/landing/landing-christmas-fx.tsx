"use client";

import { useMemo } from "react";
import { useReducedMotion } from "motion/react";

const FLAKE_COUNT = 36;

export function LandingChristmasFx() {
  const reduce = useReducedMotion();

  const flakes = useMemo(
    () =>
      Array.from({ length: FLAKE_COUNT }, (_, i) => {
        const left = ((i * 37) % 100) + (i % 7) * 0.4;
        const delay = ((i * 0.37) % 8).toFixed(2);
        const duration = (9 + (i % 7) * 1.4).toFixed(1);
        const size = 2 + (i % 4);
        const drift = ((i % 5) - 2) * 18;
        const opacity = 0.25 + (i % 5) * 0.1;
        return { left, delay, duration, size, drift, opacity };
      }),
    [],
  );

  return (
    <div className="landing-xmas-fx" aria-hidden>
      <div className="landing-xmas-garland" />
      <div className="landing-xmas-glow landing-xmas-glow-a" />
      <div className="landing-xmas-glow landing-xmas-glow-b" />
      {!reduce
        ? flakes.map((flake, i) => (
            <span
              key={i}
              className="landing-xmas-flake"
              style={{
                left: `${flake.left}%`,
                width: flake.size,
                height: flake.size,
                opacity: flake.opacity,
                animationDelay: `${flake.delay}s`,
                animationDuration: `${flake.duration}s`,
                ["--flake-drift" as string]: `${flake.drift}px`,
              }}
            />
          ))
        : null}
    </div>
  );
}
