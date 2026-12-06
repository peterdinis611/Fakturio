"use client";

import { useEffect, useState, type ComponentProps } from "react";
import {
  evalMathExpr,
  formatMathValue,
  type EvalMathOptions,
} from "@/shared/lib/math-expr";
import { Input } from "@/shared/ui/input";
import { cn } from "@/shared/lib/utils";

type Props = Omit<
  ComponentProps<"input">,
  "type" | "value" | "defaultValue" | "onChange"
> & {
  value: number | string | null | undefined;
  onValueChange: (value: number) => void;
  evalOptions?: EvalMathOptions;
  /** Display precision when not editing (default 2). */
  displayDecimals?: number;
};

/**
 * Numeric field that accepts math expressions (`8*12.5`, `(200-20)/2`).
 * Evaluates on blur / Enter and writes a finite number back.
 */
export function MathExprInput({
  value,
  onValueChange,
  evalOptions,
  displayDecimals = 2,
  className,
  onBlur,
  onKeyDown,
  ...props
}: Props) {
  const numeric =
    typeof value === "number"
      ? value
      : value === "" || value == null
        ? null
        : Number(value);

  const [text, setText] = useState(() =>
    formatMathValue(
      Number.isFinite(numeric) ? (numeric as number) : null,
      displayDecimals,
    ),
  );
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    if (document.activeElement?.id === props.id) return;
    setText(
      formatMathValue(
        Number.isFinite(numeric) ? (numeric as number) : null,
        displayDecimals,
      ),
    );
    setInvalid(false);
  }, [numeric, displayDecimals, props.id]);

  function commit(raw: string) {
    const result = evalMathExpr(raw, {
      min: 0,
      ...evalOptions,
    });
    if (result === null) {
      setInvalid(true);
      return false;
    }
    setInvalid(false);
    setText(formatMathValue(result, displayDecimals));
    onValueChange(result);
    return true;
  }

  return (
    <Input
      {...props}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      spellCheck={false}
      className={cn("data-num font-mono tabular-nums", className)}
      value={text}
      aria-invalid={invalid || props["aria-invalid"] ? true : undefined}
      title={props.title ?? "Podporuje výrazy: 8*12,5 · (100+20)/2 · 2^3"}
      onChange={(e) => {
        setText(e.target.value);
        if (invalid) setInvalid(false);
      }}
      onBlur={(e) => {
        commit(e.target.value);
        onBlur?.(e);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commit((e.target as HTMLInputElement).value);
          (e.target as HTMLInputElement).blur();
        }
        onKeyDown?.(e);
      }}
    />
  );
}
