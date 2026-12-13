export type EmailTemplateKind = "invoice" | "reminder" | "invite";

export type EmailTemplate = {
  id: string;
  kind: EmailTemplateKind;
  name: string;
  subjectTemplate: string;
  htmlBody: string;
  textBody: string | null;
  primaryColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: string;
  showLogo: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type EmailTemplatePreview = {
  subject: string;
  html: string;
  text: string;
};

export type EmailTemplateAiDraft = {
  subjectTemplate: string;
  htmlBody: string;
  textBody: string | null;
  usedAi: boolean;
};

/** Editable working copy of a template (also used for unsaved "new" drafts). */
export type EmailTemplateDraft = {
  id: string | null;
  kind: EmailTemplateKind;
  name: string;
  subjectTemplate: string;
  htmlBody: string;
  textBody: string;
  primaryColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: string;
  showLogo: boolean;
  isActive: boolean;
};
