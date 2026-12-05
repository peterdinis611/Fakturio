import { z } from "zod";
import {
  currencyCode,
  optionalBic,
  optionalIban,
  optionalString,
  optionalVariableSymbol,
  optionalVatRate,
} from "@/shared/lib/validations/common";

export type InvoiceSchemaCopy = {
  customer: string;
  description: string;
  quantity: string;
  price: string;
  items: string;
};

export function createInvoiceSchema(copy: InvoiceSchemaCopy) {
  return z.object({
    customerId: z.uuid(copy.customer),
    issueDate: optionalString,
    dueDate: optionalString,
    deliveryDate: optionalString,
    currency: currencyCode.default("EUR"),
    variableSymbol: optionalVariableSymbol,
    constantSymbol: optionalString,
    specificSymbol: optionalString,
    paymentMethod: optionalString,
    bankIban: optionalIban,
    bankBic: optionalBic,
    notes: optionalString,
    items: z
      .array(
        z.object({
          description: z.string().trim().min(1, copy.description).max(500),
          unit: z.string().trim().min(1).max(20).default("ks"),
          quantity: z.coerce.number().positive(copy.quantity),
          unitPrice: z.coerce.number().positive(copy.price),
          vatRate: optionalVatRate,
        }),
      )
      .min(1, copy.items),
  });
}

/** Server-side fallback. The form builds a locale-specific copy. */
export const invoiceSchema = createInvoiceSchema({
  customer: "Vyber zákazníka",
  description: "Popis položky je povinný",
  quantity: "Množstvo musí byť > 0",
  price: "Cena musí byť väčšia ako 0",
  items: "Pridaj aspoň jednu položku",
});

export type InvoiceFormValues = z.infer<typeof invoiceSchema>;

export type CancelSchemaCopy = {
  min: string;
  max: string;
};

export function createCancelSchema(copy: CancelSchemaCopy) {
  return z.object({
    reason: z.string().trim().min(3, copy.min).max(500, copy.max),
  });
}

export const cancelSchema = createCancelSchema({
  min: "Dôvod zrušenia je povinný",
  max: "Dôvod je príliš dlhý",
});

export type CancelFormValues = z.infer<typeof cancelSchema>;

export const markPaidSchema = z.object({
  paidAt: optionalString.optional(),
});

export type MarkPaidFormValues = z.infer<typeof markPaidSchema>;
