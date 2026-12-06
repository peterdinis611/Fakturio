"use client";

import { useMemo, useState } from "react";
import { ExpenseOcrPanel } from "@/features/expenses/ui/expense-ocr-panel";
import { InvoiceForm } from "@/features/invoices/ui/invoice-form";
import type {
  ExpenseOcrResponse,
  Invoice,
  InvoiceDocumentType,
  ServiceCatalogItem,
} from "@/shared/api/types";

type CustomerOption = {
  id: string;
  name: string;
  country?: string | null;
  icDph?: string | null;
};

type CompanyDefaults = {
  defaultVatRate: number;
  defaultCurrency: string;
  defaultPaymentMethod: string | null;
  bankIban: string | null;
  bankBic: string | null;
  defaultDueDays: number;
  isVatPayer: boolean;
  country?: string | null;
};

type Props = {
  customers: CustomerOption[];
  defaultCustomerId?: string;
  defaultDocumentType?: InvoiceDocumentType;
  catalogItems?: ServiceCatalogItem[];
  today: string;
  companyDefaults: CompanyDefaults;
};

function ocrToSeed(
  ocr: ExpenseOcrResponse,
  today: string,
  companyDefaults: CompanyDefaults,
): Invoice {
  const vatDefault =
    companyDefaults.isVatPayer === false ? 0 : companyDefaults.defaultVatRate;
  const lines =
    ocr.lines.length > 0
      ? ocr.lines
      : [
          {
            description: "",
            quantity: 1,
            unitPrice: ocr.total ?? 0,
            vatRate: vatDefault,
          },
        ];

  const issueDate = ocr.issueDate?.slice(0, 10) || today;
  const notesParts = [
    ocr.invoiceNumber ? `Doklad č. ${ocr.invoiceNumber}` : null,
    ocr.supplierName ? `Dodávateľ: ${ocr.supplierName}` : null,
    ocr.supplierIco ? `IČO ${ocr.supplierIco}` : null,
    ocr.supplierIcDph ? `IČ DPH ${ocr.supplierIcDph}` : null,
    `OCR (${ocr.engine})`,
  ].filter(Boolean);

  return {
    id: "",
    number: "",
    documentType: "Invoice",
    flow: "Received",
    status: "Draft",
    customerId: "",
    customer: {
      name: ocr.supplierName ?? "",
      ico: ocr.supplierIco,
      dic: ocr.supplierDic,
      icDph: ocr.supplierIcDph,
      email: null,
      street: null,
      city: null,
      postalCode: null,
      country: "SK",
    },
    seller: {
      name: "",
      ico: null,
      dic: null,
      icDph: null,
      email: null,
      street: null,
      city: null,
      postalCode: null,
      country: "SK",
    },
    sellerIsVatPayer: companyDefaults.isVatPayer,
    issueDate,
    dueDate: ocr.dueDate?.slice(0, 10) || issueDate,
    deliveryDate: issueDate,
    paidAt: null,
    cancelReason: null,
    cancelledAt: null,
    lastReminderSentAt: null,
    reminderCount: 0,
    currency: ocr.currency || companyDefaults.defaultCurrency || "EUR",
    variableSymbol: null,
    constantSymbol: null,
    specificSymbol: null,
    paymentMethod: companyDefaults.defaultPaymentMethod,
    bankIban: companyDefaults.bankIban,
    bankBic: companyDefaults.bankBic,
    notes: notesParts.join(" · "),
    relatedInvoiceId: null,
    relatedInvoiceNumber: null,
    subtotal: ocr.subtotal ?? 0,
    vatTotal: ocr.vatTotal ?? 0,
    total: ocr.total ?? 0,
    isOverdue: false,
    daysUntilDue: null,
    createdAt: today,
    updatedAt: today,
    items: lines.map((line, index) => ({
      id: `ocr-${index}`,
      description: line.description || "Položka z OCR",
      unit: "ks",
      quantity: line.quantity || 1,
      unitPrice: line.unitPrice,
      vatRate:
        companyDefaults.isVatPayer === false ? 0 : (line.vatRate ?? vatDefault),
      subtotal: 0,
      vatAmount: 0,
      total: 0,
      sortOrder: index,
    })),
  };
}

export function ExpenseCreateForm({
  customers,
  defaultCustomerId,
  defaultDocumentType = "Invoice",
  catalogItems = [],
  today,
  companyDefaults,
}: Props) {
  const [parsed, setParsed] = useState<ExpenseOcrResponse | null>(null);
  const [formKey, setFormKey] = useState(0);

  const initial = useMemo(
    () => (parsed ? ocrToSeed(parsed, today, companyDefaults) : null),
    [parsed, today, companyDefaults],
  );

  return (
    <>
      <ExpenseOcrPanel
        onParsed={(result) => {
          setParsed(result);
          setFormKey((k) => k + 1);
        }}
      />
      <InvoiceForm
        key={`expense-form-${formKey}`}
        customers={customers}
        defaultCustomerId={defaultCustomerId}
        defaultDocumentType={defaultDocumentType}
        defaultFlow="Received"
        catalogItems={catalogItems}
        today={today}
        companyDefaults={companyDefaults}
        initial={initial}
      />
    </>
  );
}
