"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { apiFetch } from "@/shared/api/client";
import { isApiError } from "@/shared/api/errors";
import type {
  AddressNormalize,
  AdisregStatus,
  AresVrSummary,
  BusinessDay,
  FsVatPayer,
  IbanLookup,
  IsirStatus,
  LeiLookup,
  OrsrCompanySummary,
  PostalValidate,
  RegisterUzStatements,
  RegisterUzUnit,
  RegistrSmluvStatus,
  RpvsStatus,
  SanctionsSearch,
  SkObchodnyVestnik,
  EmailTypoHint,
  PeppolLookup,
  PeppolSendResponse,
  MfEinvoiceSendResponse,
  EDeliveryList,
  EDeliveryItem,
  BankCodeLookup,
  BankCodeList,
  EuVatRates,
  Geolocate,
  MfEinvoiceLookup,
  CzJusticePdf,
  OpenDataSearch,
  AvatarLookup,
  PasswordCheck,
} from "@/shared/api/types";
import { ActionError, actionClient } from "@/shared/lib/safe-action";
import { isValidIco, normalizeIco } from "@/shared/lib/validations/sk";

export const lookupIbanAction = actionClient
  .inputSchema(
    z.object({
      iban: z
        .string()
        .trim()
        .min(15, "Zadaj IBAN")
        .transform((v) => v.replace(/\s+/g, "").toUpperCase()),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<IbanLookup>("/api/integrations/iban", {
        searchParams: { iban: parsedInput.iban },
        cache: "no-store",
      });
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "IBAN lookup zlyhal.");
      throw new ActionError("IBAN lookup zlyhal.");
    }
  });

export const lookupFsVatAction = actionClient
  .inputSchema(
    z.object({
      ico: z
        .string()
        .transform((v) => normalizeIco(v))
        .refine((v) => isValidIco(v), { message: "Neplatné IČO" }),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<FsVatPayer>(
        `/api/integrations/fs-vat/${parsedInput.ico}`,
        { cache: "no-store" },
      );
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "FS DPH lookup zlyhal.");
      throw new ActionError("FS DPH lookup zlyhal.");
    }
  });

export const normalizeAddressAction = actionClient
  .inputSchema(
    z.object({
      q: z.string().trim().min(3, "Zadaj aspoň 3 znaky"),
      country: z.string().trim().optional().default("SK"),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<AddressNormalize>("/api/integrations/address", {
        searchParams: { q: parsedInput.q, country: parsedInput.country },
        cache: "no-store",
      });
    } catch (error) {
      if (isApiError(error)) {
        throw new ActionError(error.message || "Normalizácia adresy zlyhala.");
      }
      throw new ActionError("Normalizácia adresy zlyhala.");
    }
  });

export const lookupOrsrAction = actionClient
  .inputSchema(
    z.object({
      ico: z
        .string()
        .transform((v) => normalizeIco(v))
        .refine((v) => isValidIco(v), { message: "Neplatné IČO" }),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<OrsrCompanySummary>(
        `/api/integrations/orsr/${parsedInput.ico}`,
        { cache: "no-store" },
      );
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "ORSR lookup zlyhal.");
      throw new ActionError("ORSR lookup zlyhal.");
    }
  });

export const lookupAdisregAction = actionClient
  .inputSchema(
    z.object({
      dic: z
        .string()
        .trim()
        .min(8, "Zadaj DIČ")
        .transform((v) => v.replace(/^CZ/i, "").replace(/\D/g, ""))
        .refine((v) => /^\d{8,10}$/.test(v), { message: "Neplatné DIČ (8–10 číslic)" }),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<AdisregStatus>(
        `/api/integrations/adisreg/${parsedInput.dic}`,
        { cache: "no-store" },
      );
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "ADISREG lookup zlyhal.");
      throw new ActionError("ADISREG lookup zlyhal.");
    }
  });

export const lookupIsirAction = actionClient
  .inputSchema(
    z.object({
      ico: z
        .string()
        .transform((v) => normalizeIco(v))
        .refine((v) => isValidIco(v), { message: "Neplatné IČO" }),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<IsirStatus>("/api/integrations/isir", {
        searchParams: { ico: parsedInput.ico },
        cache: "no-store",
      });
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "ISIR lookup zlyhal.");
      throw new ActionError("ISIR lookup zlyhal.");
    }
  });

export const lookupRegisterUzAction = actionClient
  .inputSchema(
    z.object({
      ico: z
        .string()
        .transform((v) => normalizeIco(v))
        .refine((v) => isValidIco(v), { message: "Neplatné IČO" }),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<RegisterUzUnit>("/api/integrations/register-uz", {
        searchParams: { ico: parsedInput.ico },
        cache: "no-store",
      });
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "RegisterUZ lookup zlyhal.");
      throw new ActionError("RegisterUZ lookup zlyhal.");
    }
  });

export const validatePostalAction = actionClient
  .inputSchema(
    z.object({
      code: z
        .string()
        .trim()
        .min(5, "Zadaj PSČ")
        .transform((v) => v.replace(/\D/g, ""))
        .refine((v) => /^\d{5}$/.test(v), { message: "PSČ musí mať 5 číslic" }),
      country: z.string().trim().optional().default("SK"),
      city: z.string().trim().optional(),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<PostalValidate>("/api/integrations/postal", {
        searchParams: {
          code: parsedInput.code,
          country: parsedInput.country,
          ...(parsedInput.city ? { city: parsedInput.city } : {}),
        },
        cache: "no-store",
      });
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "PSČ validácia zlyhala.");
      throw new ActionError("PSČ validácia zlyhala.");
    }
  });

export const lookupAresVrAction = actionClient
  .inputSchema(
    z.object({
      ico: z
        .string()
        .transform((v) => normalizeIco(v))
        .refine((v) => isValidIco(v), { message: "Neplatné IČO" }),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<AresVrSummary>(
        `/api/integrations/ares-vr/${parsedInput.ico}`,
        { cache: "no-store" },
      );
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "ARES VR lookup zlyhal.");
      throw new ActionError("ARES VR lookup zlyhal.");
    }
  });

export const lookupRegisterUzStatementsAction = actionClient
  .inputSchema(
    z.object({
      ico: z
        .string()
        .transform((v) => normalizeIco(v))
        .refine((v) => isValidIco(v), { message: "Neplatné IČO" }),
      take: z.number().int().min(1).max(10).optional().default(5),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<RegisterUzStatements>(
        "/api/integrations/register-uz/statements",
        {
          searchParams: {
            ico: parsedInput.ico,
            take: String(parsedInput.take),
          },
          cache: "no-store",
        },
      );
    } catch (error) {
      if (isApiError(error)) {
        throw new ActionError(error.message || "RegisterUZ závierky zlyhali.");
      }
      throw new ActionError("RegisterUZ závierky zlyhali.");
    }
  });

export const businessDayAction = actionClient
  .inputSchema(
    z.object({
      from: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Neplatný dátum"),
      addDays: z.number().int().min(0).max(365).optional().default(0),
      country: z.string().trim().optional().default("SK"),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<BusinessDay>("/api/integrations/business-day", {
        searchParams: {
          from: parsedInput.from,
          addDays: String(parsedInput.addDays),
          country: parsedInput.country,
        },
        cache: "no-store",
      });
    } catch (error) {
      if (isApiError(error)) {
        throw new ActionError(error.message || "Výpočet pracovného dňa zlyhal.");
      }
      throw new ActionError("Výpočet pracovného dňa zlyhal.");
    }
  });

export const lookupRpvsAction = actionClient
  .inputSchema(
    z.object({
      ico: z
        .string()
        .transform((v) => normalizeIco(v))
        .refine((v) => isValidIco(v), { message: "Neplatné IČO" }),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<RpvsStatus>("/api/integrations/rpvs", {
        searchParams: { ico: parsedInput.ico },
        cache: "no-store",
      });
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "RPVS lookup zlyhal.");
      throw new ActionError("RPVS lookup zlyhal.");
    }
  });

export const lookupRegistrSmluvAction = actionClient
  .inputSchema(
    z.object({
      ico: z
        .string()
        .transform((v) => normalizeIco(v))
        .refine((v) => isValidIco(v), { message: "Neplatné IČO" }),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<RegistrSmluvStatus>("/api/integrations/registr-smluv", {
        searchParams: { ico: parsedInput.ico },
        cache: "no-store",
      });
    } catch (error) {
      if (isApiError(error)) {
        throw new ActionError(error.message || "Registr smluv lookup zlyhal.");
      }
      throw new ActionError("Registr smluv lookup zlyhal.");
    }
  });

export const lookupSanctionsAction = actionClient
  .inputSchema(
    z.object({
      q: z.string().trim().min(2, "Zadaj aspoň 2 znaky"),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<SanctionsSearch>("/api/integrations/sanctions", {
        searchParams: { q: parsedInput.q },
        cache: "no-store",
      });
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "Sanctions lookup zlyhal.");
      throw new ActionError("Sanctions lookup zlyhal.");
    }
  });

export const lookupObchodnyVestnikAction = actionClient
  .inputSchema(
    z.object({
      ico: z
        .string()
        .transform((v) => normalizeIco(v))
        .refine((v) => isValidIco(v), { message: "Neplatné IČO" }),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<SkObchodnyVestnik>("/api/integrations/obchodny-vestnik", {
        searchParams: { ico: parsedInput.ico },
        cache: "no-store",
      });
    } catch (error) {
      if (isApiError(error)) {
        throw new ActionError(error.message || "Obchodný vestník lookup zlyhal.");
      }
      throw new ActionError("Obchodný vestník lookup zlyhal.");
    }
  });

export const emailTypoHintAction = actionClient
  .inputSchema(
    z.object({
      email: z.string().trim().min(5, "Zadaj e-mail"),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<EmailTypoHint>("/api/integrations/email-typo", {
        searchParams: { email: parsedInput.email },
        cache: "no-store",
      });
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "Kontrola e-mailu zlyhala.");
      throw new ActionError("Kontrola e-mailu zlyhala.");
    }
  });

export const lookupPeppolAction = actionClient
  .inputSchema(
    z.object({
      ico: z
        .string()
        .transform((v) => normalizeIco(v))
        .refine((v) => isValidIco(v), { message: "Neplatné IČO" }),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<PeppolLookup>("/api/integrations/peppol", {
        searchParams: { ico: parsedInput.ico },
        cache: "no-store",
      });
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "Peppol lookup zlyhal.");
      throw new ActionError("Peppol lookup zlyhal.");
    }
  });

export const sendPeppolAction = actionClient
  .inputSchema(
    z.object({
      invoiceId: z.string().uuid(),
      participantId: z.string().trim().optional(),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      const data = await apiFetch<PeppolSendResponse>(
        "/api/integrations/peppol/send",
        {
          method: "POST",
          body: {
            invoiceId: parsedInput.invoiceId,
            ...(parsedInput.participantId
              ? { participantId: parsedInput.participantId }
              : {}),
          },
          cache: "no-store",
        },
      );
      return { ok: true as const, notImplemented: false as const, data };
    } catch (error) {
      if (isApiError(error) && error.status === 501) {
        return {
          ok: false as const,
          notImplemented: true as const,
          message: error.message,
        };
      }
      if (isApiError(error)) {
        throw new ActionError(error.message || "Peppol odoslanie zlyhalo.", {
          status: error.status,
          code: error.problem.code,
        });
      }
      throw new ActionError("Peppol odoslanie zlyhalo.");
    }
  });

export const lookupLeiAction = actionClient
  .inputSchema(
    z.object({
      ico: z
        .string()
        .transform((v) => normalizeIco(v))
        .refine((v) => isValidIco(v), { message: "Neplatné IČO" }),
      jurisdiction: z.string().trim().optional(),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<LeiLookup>("/api/integrations/lei", {
        searchParams: {
          ico: parsedInput.ico,
          ...(parsedInput.jurisdiction
            ? { jurisdiction: parsedInput.jurisdiction.toUpperCase() }
            : {}),
        },
        cache: "no-store",
      });
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "LEI lookup zlyhal.");
      throw new ActionError("LEI lookup zlyhal.");
    }
  });

const icoSchema = z
  .string()
  .transform((v) => normalizeIco(v))
  .refine((v) => isValidIco(v), { message: "Neplatné IČO" });

export const lookupBankCodeAction = actionClient
  .inputSchema(
    z.object({
      code: z
        .string()
        .trim()
        .min(1, "Zadaj kód banky")
        .transform((v) => v.replace(/\s+/g, "")),
      country: z.string().trim().optional().default("SK"),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<BankCodeLookup>(
        `/api/banks/${encodeURIComponent(parsedInput.code)}`,
        {
          searchParams: {
            country: parsedInput.country.toUpperCase(),
          },
          cache: "no-store",
        },
      );
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "Kód banky sa nepodarilo overiť.");
      throw new ActionError("Kód banky sa nepodarilo overiť.");
    }
  });

export const listBankCodesAction = actionClient
  .inputSchema(
    z.object({
      country: z.string().trim().optional().default("SK"),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<BankCodeList>("/api/banks", {
        searchParams: { country: parsedInput.country.toUpperCase() },
        cache: "no-store",
      });
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "Zoznam bánk sa nepodarilo načítať.");
      throw new ActionError("Zoznam bánk sa nepodarilo načítať.");
    }
  });

export const getEuVatRatesAction = actionClient
  .inputSchema(
    z.object({
      country: z.string().trim().optional(),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<EuVatRates>("/api/integrations/vat-rates", {
        searchParams: {
          ...(parsedInput.country
            ? { country: parsedInput.country.toUpperCase() }
            : {}),
        },
        next: { revalidate: 60 * 60 },
      });
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "Sadzby DPH sa nepodarilo načítať.");
      throw new ActionError("Sadzby DPH sa nepodarilo načítať.");
    }
  });

export const geolocateAction = actionClient
  .inputSchema(
    z.object({
      ip: z.string().trim().optional(),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      let ip = parsedInput.ip;
      if (!ip) {
        const h = await headers();
        ip =
          h.get("x-forwarded-for")?.split(",")[0]?.trim()
          || h.get("x-real-ip")?.trim()
          || undefined;
      }
      return await apiFetch<Geolocate>("/api/integrations/geolocate", {
        searchParams: { ...(ip ? { ip } : {}) },
        cache: "no-store",
      });
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "Geolokácia zlyhala.");
      throw new ActionError("Geolokácia zlyhala.");
    }
  });

export const lookupMfEinvoiceAction = actionClient
  .inputSchema(z.object({ ico: icoSchema }))
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<MfEinvoiceLookup>("/api/integrations/einvoice", {
        searchParams: { ico: parsedInput.ico },
        cache: "no-store",
      });
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "E-faktúra lookup zlyhal.");
      throw new ActionError("E-faktúra lookup zlyhal.");
    }
  });

export const sendMfEinvoiceAction = actionClient
  .inputSchema(
    z.object({
      invoiceId: z.string().uuid(),
      test: z.boolean().optional(),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<MfEinvoiceSendResponse>("/api/integrations/einvoice/send", {
        method: "POST",
        body: {
          invoiceId: parsedInput.invoiceId,
          test: parsedInput.test ?? false,
        },
        cache: "no-store",
      });
    } catch (error) {
      if (isApiError(error)) {
        throw new ActionError(error.message || "MF odoslanie zlyhalo.", {
          status: error.status,
          code: error.problem.code,
        });
      }
      throw new ActionError("MF odoslanie zlyhalo.");
    }
  });

export const listEDeliveriesAction = actionClient
  .inputSchema(z.object({ invoiceId: z.string().uuid() }))
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<EDeliveryList>(
        `/api/invoices/${parsedInput.invoiceId}/edeliveries`,
        { cache: "no-store" },
      );
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "História e-doručení zlyhala.");
      throw new ActionError("História e-doručení zlyhala.");
    }
  });

export const refreshEDeliveryAction = actionClient
  .inputSchema(z.object({ deliveryId: z.string().uuid() }))
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<EDeliveryItem>(
        `/api/integrations/edeliveries/${parsedInput.deliveryId}/refresh`,
        { method: "POST", cache: "no-store" },
      );
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "Obnova stavu zlyhala.");
      throw new ActionError("Obnova stavu zlyhala.");
    }
  });

export const lookupCzJusticePdfAction = actionClient
  .inputSchema(z.object({ ico: icoSchema }))
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<CzJusticePdf>("/api/integrations/cz-justice-pdf", {
        searchParams: { ico: parsedInput.ico },
        cache: "no-store",
      });
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "Justice.cz lookup zlyhal.");
      throw new ActionError("Justice.cz lookup zlyhal.");
    }
  });

export const searchOpenDataAction = actionClient
  .inputSchema(
    z.object({
      q: z.string().trim().min(2, "Zadaj aspoň 2 znaky"),
      country: z.string().trim().optional(),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<OpenDataSearch>("/api/integrations/open-data", {
        searchParams: {
          q: parsedInput.q,
          ...(parsedInput.country
            ? { country: parsedInput.country.toUpperCase() }
            : {}),
        },
        cache: "no-store",
      });
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "Open data vyhľadávanie zlyhalo.");
      throw new ActionError("Open data vyhľadávanie zlyhalo.");
    }
  });

export const lookupAvatarAction = actionClient
  .inputSchema(
    z.object({
      email: z.string().trim().min(5, "Zadaj e-mail"),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<AvatarLookup>("/api/integrations/avatar", {
        searchParams: { email: parsedInput.email },
        cache: "no-store",
      });
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "Avatar sa nepodarilo načítať.");
      throw new ActionError("Avatar sa nepodarilo načítať.");
    }
  });

export const checkPasswordAction = actionClient
  .inputSchema(
    z.object({
      password: z.string().min(1, "Zadaj heslo"),
    }),
  )
  .action(async ({ parsedInput }) => {
    try {
      return await apiFetch<PasswordCheck>("/api/integrations/password-check", {
        method: "POST",
        body: { password: parsedInput.password },
        skipAuth: true,
        cache: "no-store",
      });
    } catch (error) {
      if (isApiError(error)) throw new ActionError(error.message || "Kontrola hesla zlyhala.");
      throw new ActionError("Kontrola hesla zlyhala.");
    }
  });
