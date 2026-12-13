"use client";

import { useEffect } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import { Table } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import { useTranslations } from "next-intl";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Eraser,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Strikethrough,
  Underline as UnderlineIcon,
  Undo2,
  Unlink,
} from "@/shared/icons";
import { cn } from "@/shared/lib/utils";
import { isSafeHttpUrl } from "@/shared/lib/sanitize-html";

const TOKEN_URI = /^\{\{\s*[a-zA-Z0-9_]+\s*\}\}$/;

/** Link that keeps inline `style` (CTA buttons) and allows `{{token}}` hrefs. */
const EmailLink = Link.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      style: {
        default: null,
        parseHTML: (el) => (el as HTMLElement).getAttribute("style"),
        renderHTML: (attrs) => (attrs.style ? { style: attrs.style } : {}),
      },
    };
  },
});

const COLORS = [
  { value: "", label: "—" },
  { value: "#12151a", label: "#12151a" },
  { value: "#b91c1c", label: "#b91c1c" },
  { value: "#c2410c", label: "#c2410c" },
  { value: "#166534", label: "#166534" },
  { value: "#1d4ed8", label: "#1d4ed8" },
  { value: "#6b7280", label: "#6b7280" },
] as const;

function Btn({
  active,
  disabled,
  onClick,
  label,
  children,
}: {
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "inline-flex size-7 items-center justify-center rounded-[3px] text-muted-foreground transition-colors",
        "hover:bg-raised hover:text-ink disabled:pointer-events-none disabled:opacity-40",
        active && "bg-ink text-ground hover:bg-ink hover:text-ground",
      )}
    >
      {children}
    </button>
  );
}

function Sep() {
  return <span className="mx-0.5 h-4 w-px shrink-0 bg-border" aria-hidden />;
}

type Props = {
  value: string;
  onChange: (html: string) => void;
  onEditor?: (editor: Editor | null) => void;
  onFocus?: () => void;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
};

export function EmailBodyEditor({
  value,
  onChange,
  onEditor,
  onFocus,
  placeholder,
  disabled,
  id,
}: Props) {
  const t = useTranslations("EmailTemplates");

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: false,
        underline: false,
      }),
      TextStyle,
      Color,
      Underline,
      EmailLink.configure({
        openOnClick: false,
        autolink: true,
        defaultProtocol: "https",
        protocols: ["http", "https", "mailto"],
        isAllowedUri: (url, ctx) =>
          TOKEN_URI.test(url.trim()) || ctx.defaultValidate(url),
        HTMLAttributes: {
          rel: "noopener noreferrer nofollow",
          target: "_blank",
        },
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
        alignments: ["left", "center", "right"],
      }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({ placeholder: placeholder ?? "" }),
    ],
    content: value || "",
    editable: !disabled,
    editorProps: {
      attributes: {
        id: id ?? "email-body",
        class:
          "note-editor-content min-h-[18rem] px-3 py-2.5 text-[14px] leading-relaxed text-ink outline-none focus-visible:outline-none",
      },
    },
    onFocus: () => onFocus?.(),
    onUpdate: ({ editor: ed }) => {
      onChange(ed.isEmpty ? "" : ed.getHTML());
    },
  });

  useEffect(() => {
    onEditor?.(editor ?? null);
    return () => onEditor?.(null);
  }, [editor, onEditor]);

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled);
  }, [disabled, editor]);

  useEffect(() => {
    if (!editor) return;
    const current = editor.isEmpty ? "" : editor.getHTML();
    if ((value || "") === current) return;
    editor.commands.setContent(value || "", { emitUpdate: false });
  }, [value, editor]);

  const off = disabled || !editor;
  const activeColor =
    (editor?.getAttributes("textStyle").color as string | undefined) ?? "";

  function promptLink() {
    if (!editor) return;
    const previous = editor.getAttributes("link").href as string | undefined;
    const next = window.prompt(t("linkPrompt"), previous ?? "https://");
    if (next === null) return;
    const href = next.trim();
    if (!href) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    if (!TOKEN_URI.test(href) && !isSafeHttpUrl(href) && !/^mailto:/i.test(href))
      return;
    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({ href, target: "_blank", rel: "noopener noreferrer nofollow" })
      .run();
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-[4px] border border-border bg-ground transition-colors",
        "focus-within:border-ink focus-within:ring-2 focus-within:ring-ink/15",
        disabled && "opacity-60",
      )}
    >
      <div className="flex flex-wrap items-center gap-0.5 border-b border-border bg-raised/35 px-1.5 py-1">
        <Btn
          label={t("bold")}
          active={editor?.isActive("bold")}
          disabled={off}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        >
          <Bold className="size-3.5" aria-hidden />
        </Btn>
        <Btn
          label={t("italic")}
          active={editor?.isActive("italic")}
          disabled={off}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        >
          <Italic className="size-3.5" aria-hidden />
        </Btn>
        <Btn
          label={t("underline")}
          active={editor?.isActive("underline")}
          disabled={off}
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
        >
          <UnderlineIcon className="size-3.5" aria-hidden />
        </Btn>
        <Btn
          label={t("strike")}
          active={editor?.isActive("strike")}
          disabled={off}
          onClick={() => editor?.chain().focus().toggleStrike().run()}
        >
          <Strikethrough className="size-3.5" aria-hidden />
        </Btn>
        <Sep />
        <Btn
          label={t("h1")}
          active={editor?.isActive("heading", { level: 1 })}
          disabled={off}
          onClick={() =>
            editor?.chain().focus().toggleHeading({ level: 1 }).run()
          }
        >
          <Heading1 className="size-3.5" aria-hidden />
        </Btn>
        <Btn
          label={t("h2")}
          active={editor?.isActive("heading", { level: 2 })}
          disabled={off}
          onClick={() =>
            editor?.chain().focus().toggleHeading({ level: 2 }).run()
          }
        >
          <Heading2 className="size-3.5" aria-hidden />
        </Btn>
        <Btn
          label={t("h3")}
          active={editor?.isActive("heading", { level: 3 })}
          disabled={off}
          onClick={() =>
            editor?.chain().focus().toggleHeading({ level: 3 }).run()
          }
        >
          <Heading3 className="size-3.5" aria-hidden />
        </Btn>
        <Sep />
        <Btn
          label={t("bulletList")}
          active={editor?.isActive("bulletList")}
          disabled={off}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          <List className="size-3.5" aria-hidden />
        </Btn>
        <Btn
          label={t("orderedList")}
          active={editor?.isActive("orderedList")}
          disabled={off}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="size-3.5" aria-hidden />
        </Btn>
        <Btn
          label={t("quote")}
          active={editor?.isActive("blockquote")}
          disabled={off}
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
        >
          <Quote className="size-3.5" aria-hidden />
        </Btn>
        <Sep />
        <Btn
          label={t("alignLeft")}
          active={editor?.isActive({ textAlign: "left" })}
          disabled={off}
          onClick={() => editor?.chain().focus().setTextAlign("left").run()}
        >
          <AlignLeft className="size-3.5" aria-hidden />
        </Btn>
        <Btn
          label={t("alignCenter")}
          active={editor?.isActive({ textAlign: "center" })}
          disabled={off}
          onClick={() => editor?.chain().focus().setTextAlign("center").run()}
        >
          <AlignCenter className="size-3.5" aria-hidden />
        </Btn>
        <Btn
          label={t("alignRight")}
          active={editor?.isActive({ textAlign: "right" })}
          disabled={off}
          onClick={() => editor?.chain().focus().setTextAlign("right").run()}
        >
          <AlignRight className="size-3.5" aria-hidden />
        </Btn>
        <Sep />
        <Btn
          label={t("link")}
          active={editor?.isActive("link")}
          disabled={off}
          onClick={promptLink}
        >
          <Link2 className="size-3.5" aria-hidden />
        </Btn>
        <Btn
          label={t("unlink")}
          disabled={off || !editor?.isActive("link")}
          onClick={() =>
            editor?.chain().focus().extendMarkRange("link").unsetLink().run()
          }
        >
          <Unlink className="size-3.5" aria-hidden />
        </Btn>
        <Sep />
        <span className="flex items-center gap-1 px-1" role="group">
          {COLORS.map((c) => (
            <button
              key={c.value || "none"}
              type="button"
              title={c.value ? c.label : t("colorReset")}
              aria-label={c.value ? c.label : t("colorReset")}
              aria-pressed={activeColor === c.value}
              disabled={off}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() =>
                c.value
                  ? editor?.chain().focus().setColor(c.value).run()
                  : editor?.chain().focus().unsetColor().run()
              }
              className={cn(
                "size-4 rounded-[3px] border border-border transition-transform hover:scale-110 disabled:opacity-40",
                activeColor === c.value &&
                  "ring-2 ring-ink ring-offset-1 ring-offset-ground",
              )}
              style={
                c.value
                  ? { backgroundColor: c.value }
                  : {
                      background:
                        "linear-gradient(135deg, transparent 46%, var(--border) 46%, var(--border) 54%, transparent 54%)",
                    }
              }
            />
          ))}
        </span>
        <Sep />
        <Btn
          label={t("clearFormat")}
          disabled={off}
          onClick={() =>
            editor?.chain().focus().unsetAllMarks().clearNodes().run()
          }
        >
          <Eraser className="size-3.5" aria-hidden />
        </Btn>
        <Btn
          label={t("undo")}
          disabled={off || !editor?.can().undo()}
          onClick={() => editor?.chain().focus().undo().run()}
        >
          <Undo2 className="size-3.5" aria-hidden />
        </Btn>
        <Btn
          label={t("redo")}
          disabled={off || !editor?.can().redo()}
          onClick={() => editor?.chain().focus().redo().run()}
        >
          <Redo2 className="size-3.5" aria-hidden />
        </Btn>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
