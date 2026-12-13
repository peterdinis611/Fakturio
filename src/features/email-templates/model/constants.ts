import type {
  EmailTemplate,
  EmailTemplateDraft,
  EmailTemplateKind,
} from "@/features/email-templates/model/types";

export const EMAIL_TEMPLATE_KINDS: readonly EmailTemplateKind[] = [
  "invoice",
  "reminder",
  "invite",
] as const;

export const EMAIL_FONTS = [
  { value: "Georgia, serif", label: "Georgia" },
  { value: '"Times New Roman", Times, serif', label: "Times New Roman" },
  { value: "Arial, Helvetica, sans-serif", label: "Arial" },
  {
    value: '"Helvetica Neue", Helvetica, Arial, sans-serif',
    label: "Helvetica Neue",
  },
  { value: "Verdana, Geneva, sans-serif", label: "Verdana" },
  { value: "Tahoma, Geneva, sans-serif", label: "Tahoma" },
  { value: '"Trebuchet MS", Helvetica, sans-serif', label: "Trebuchet MS" },
  { value: '"Courier New", Courier, monospace', label: "Courier New" },
] as const;

export const EMAIL_TOKENS = [
  "companyName",
  "customerName",
  "invoiceNumber",
  "total",
  "currency",
  "dueDate",
  "variableSymbol",
  "iban",
  "publicUrl",
  "message",
  "acceptUrl",
  "role",
  "inviter",
] as const;

export type EmailToken = (typeof EMAIL_TOKENS)[number];

/** Tokens that make sense per kind (others stay available but de-emphasised). */
export const TOKENS_BY_KIND: Record<EmailTemplateKind, readonly EmailToken[]> = {
  invoice: [
    "companyName",
    "customerName",
    "invoiceNumber",
    "total",
    "currency",
    "dueDate",
    "variableSymbol",
    "iban",
    "publicUrl",
    "message",
  ],
  reminder: [
    "companyName",
    "customerName",
    "invoiceNumber",
    "total",
    "currency",
    "dueDate",
    "variableSymbol",
    "iban",
    "publicUrl",
  ],
  invite: ["companyName", "acceptUrl", "role", "inviter"],
};

export const DEFAULT_PRIMARY = "#12151a";
export const DEFAULT_BACKGROUND = "#ffffff";
export const DEFAULT_TEXT = "#1a1a1a";

export function emptyDraft(kind: EmailTemplateKind): EmailTemplateDraft {
  return {
    id: null,
    kind,
    name: "",
    subjectTemplate: "",
    htmlBody: "",
    textBody: "",
    primaryColor: DEFAULT_PRIMARY,
    backgroundColor: DEFAULT_BACKGROUND,
    textColor: DEFAULT_TEXT,
    fontFamily: EMAIL_FONTS[0].value,
    showLogo: true,
    isActive: false,
  };
}

export function draftFromTemplate(
  t: EmailTemplate,
): EmailTemplateDraft {
  return {
    id: t.id,
    kind: t.kind,
    name: t.name,
    subjectTemplate: t.subjectTemplate,
    htmlBody: t.htmlBody,
    textBody: t.textBody ?? "",
    primaryColor: t.primaryColor,
    backgroundColor: t.backgroundColor,
    textColor: t.textColor,
    fontFamily: t.fontFamily,
    showLogo: t.showLogo,
    isActive: t.isActive,
  };
}

export const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
