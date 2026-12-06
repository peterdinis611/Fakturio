"use client";

import { Markdown } from "@tanstack/markdown/react";
import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/shared/lib/utils";

type AnchorProps = ComponentPropsWithoutRef<"a">;

const markdownComponents = {
  a(props: AnchorProps) {
    const href = props.href ?? "";
    const hasProtocol = /^[a-z][a-z0-9+.-]*:/i.test(href);
    const allowed =
      !hasProtocol || /^(https?:|mailto:|tel:)/i.test(href);
    const safeHref = allowed ? href : undefined;
    const external = /^https?:\/\//i.test(safeHref || "");

    return (
      <a
        {...props}
        href={safeHref}
        className={cn("note-link", props.className)}
        rel={external ? "nofollow noopener noreferrer" : props.rel}
        target={external ? "_blank" : props.target}
      />
    );
  },
};

/** Renders stored Markdown note body via TanStack Markdown (safe defaults). */
export function NoteMarkdown({
  source,
  className,
  clamp = false,
}: {
  source: string;
  className?: string;
  clamp?: boolean;
}) {
  if (!source.trim()) return null;

  return (
    <div
      className={cn(
        "note-body note-markdown",
        clamp && "note-body--clamp",
        className,
      )}
    >
      <Markdown components={markdownComponents}>{source}</Markdown>
    </div>
  );
}
