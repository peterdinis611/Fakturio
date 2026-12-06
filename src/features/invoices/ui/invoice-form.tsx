"use client";

import { addDays, format, parseISO } from "date-fns";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useFieldArray, useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  formatForDisplay,
  useAppHotkeys,
  useHotkeys,
} from "@tanstack/react-hotkeys";
import { toast } from "@/shared/toast";
import { PlusIcon, Trash2Icon } from "@/shared/icons";
import {
  createInvoiceAction,
  updateInvoiceAction,
} from "@/features/invoices/api/invoices";
import { CreateCustomerDialog } from "@/features/customers/ui/create-customer-dialog";
import { CatalogPicker } from "@/features/invoices/ui/catalog-picker";
import { LineTemplatesMenu } from "@/features/invoices/ui/line-templates";
import type {
  Invoice,
  DocumentFlow,
  InvoiceDocumentType,
  ServiceCatalogItem,
} from "@/shared/api/types";
import { documentTypeLabel, formatMoney, statusLabelFor } from "@/shared/lib/format";
import type { z } from "zod";
import { actionErrorMessage, toFieldErrors } from "@/shared/lib/action-utils";
import { useUnsavedChanges } from "@/shared/hooks/use-unsaved-changes";
import {
  createInvoiceSchema,
  invoiceSchema,
  type InvoiceFormValues,
} from "@/entities/invoice/model/schema";
import { cn } from "@/shared/lib/utils";
import type { AppLocale } from "@/i18n/routing";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  allItemsZeroVat,
  isReverseCharge,
} from "@/features/invoices/lib/reverse-charge";
import { FxRateHint } from "@/features/fx/ui/fx-rate-hint";
import { BusinessDayButton } from "@/features/integrations/ui/business-day-button";
import { VatRateHint } from "@/features/integrations/ui/vat-rate-hint";
import { IbanLookupField } from "@/features/integrations/ui/iban-lookup-field";
import { CurrencySelect } from "@/shared/ui/currency-select";
import { DatePicker } from "@/shared/ui/date-picker";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { MathExprInput } from "@/shared/ui/math-expr-input";
import { PaymentMethodSelect } from "@/shared/ui/payment-method-select";
import { Textarea } from "@/shared/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

type InvoiceFormInput = z.input<typeof invoiceSchema>;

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

type CustomerOption = {
  id: string;
  name: string;
  country?: string | null;
  icDph?: string | null;
};

type InvoiceFormProps = {
  customers: CustomerOption[];
  initial?: Invoice | null;
  companyDefaults?: CompanyDefaults;
  defaultCustomerId?: string;
  defaultDocumentType?: InvoiceDocumentType;
  defaultFlow?: DocumentFlow;
  catalogItems?: ServiceCatalogItem[];
  /** YYYY-MM-DD captured on the server so prerender stays deterministic. */
  today: string;
};

function dateInputValue(value: string | null | undefined) {
  if (!value) return "";
  return value.slice(0, 10);
}

function addDaysIso(from: string, days: number) {
  return format(addDays(parseISO(from), days), "yyyy-MM-dd");
}

function toFormValues(
  today: string,
  initial: Invoice | null | undefined,
  companyDefaults?: CompanyDefaults,
  defaultCustomerId?: string,
): InvoiceFormInput {
  const dueDays = companyDefaults?.defaultDueDays ?? 14;

  if (initial?.id || (initial && initial.items.length > 0)) {
    return {
      customerId: initial.customerId || defaultCustomerId || "",
      issueDate: dateInputValue(initial.issueDate) || today,
      dueDate: dateInputValue(initial.dueDate) || addDaysIso(today, dueDays),
      deliveryDate: dateInputValue(initial.deliveryDate),
      currency: initial.currency || companyDefaults?.defaultCurrency || "EUR",
      variableSymbol: initial.variableSymbol ?? "",
      constantSymbol: initial.constantSymbol ?? "",
      specificSymbol: initial.specificSymbol ?? "",
      paymentMethod:
        initial.paymentMethod ?? companyDefaults?.defaultPaymentMethod ?? "",
      bankIban: initial.bankIban ?? companyDefaults?.bankIban ?? "",
      bankBic: initial.bankBic ?? companyDefaults?.bankBic ?? "",
      notes: initial.notes ?? "",
      items: initial.items.map((item) => ({
        description: item.description,
        unit: item.unit,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        vatRate: companyDefaults?.isVatPayer === false ? 0 : item.vatRate,
      })),
    };
  }

  const vatDefault =
    companyDefaults?.isVatPayer === false
      ? 0
      : (companyDefaults?.defaultVatRate ?? 23);

  return {
    customerId: defaultCustomerId ?? "",
    issueDate: today,
    dueDate: addDaysIso(today, dueDays),
    deliveryDate: "",
    currency: companyDefaults?.defaultCurrency ?? "EUR",
    variableSymbol: "",
    constantSymbol: "",
    specificSymbol: "",
    paymentMethod: companyDefaults?.defaultPaymentMethod ?? "",
    bankIban: companyDefaults?.bankIban ?? "",
    bankBic: companyDefaults?.bankBic ?? "",
    notes: "",
    items: [
      {
        description: "",
        unit: "ks",
        quantity: 1,
        unitPrice: 0,
        vatRate: vatDefault,
      },
    ],
  };
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs text-destructive">{message}</p>;
}

function lineTotal(quantity: number, unitPrice: number, vatRate: number | null | undefined) {
  const sub = quantity * unitPrice;
  const rate = vatRate ?? 0;
  return sub + sub * (rate / 100);
}

export function InvoiceForm({
  customers,
  initial,
  companyDefaults,
  defaultCustomerId,
  defaultDocumentType = "Invoice",
  defaultFlow = "Issued",
  catalogItems = [],
  today,
}: InvoiceFormProps) {
  const t = useTranslations("InvoiceDetail");
  const ti = useTranslations("Invoices");
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [customerOptions, setCustomerOptions] = useState(customers);
  const [documentType, setDocumentType] = useState<InvoiceDocumentType>(() => {
    const fromInitial = initial?.documentType;
    if (
      fromInitial &&
      fromInitial !== "CreditNote"
    ) {
      return fromInitial;
    }
    if (
      defaultDocumentType &&
      defaultDocumentType !== "CreditNote"
    ) {
      return defaultDocumentType;
    }
    return "Invoice";
  });
  const isEdit = Boolean(initial?.id);
  const readOnly = isEdit && initial!.status !== "Draft";
  const isVatPayer = companyDefaults?.isVatPayer !== false;

  const validationSchema = useMemo(
    () =>
      createInvoiceSchema({
        customer: t("validationCustomer"),
        description: t("validationDescription"),
        quantity: t("validationQuantity"),
        price: t("validationPrice"),
        items: t("validationItems"),
      }),
    [t],
  );

  const form = useForm<InvoiceFormInput, unknown, InvoiceFormValues>({
    resolver: zodResolver(validationSchema),
    defaultValues: toFormValues(today, initial, companyDefaults, defaultCustomerId),
  });

  const {
    register,
    handleSubmit,
    control,
    watch,
    setError,
    setValue,
    reset,
    formState: { errors, isDirty },
  } = form;

  const { allowLeave } = useUnsavedChanges(
    !readOnly && isDirty,
    t("unsavedConfirm"),
  );

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  const watchedItems = watch("items");
  const currency = watch("currency") || "EUR";
  const issueDate = watch("issueDate");
  const bankIban = watch("bankIban");
  const watchedCustomerId = watch("customerId");

  const reverseCharge = useMemo(() => {
    if ((initial?.flow ?? defaultFlow) === "Received") return false;
    const customer = customerOptions.find((c) => c.id === watchedCustomerId);
    if (!customer) return false;
    return isReverseCharge({
      sellerIsVatPayer: isVatPayer,
      sellerCountry: companyDefaults?.country,
      customerCountry: customer.country,
      customerIcDph: customer.icDph,
      itemsAllZeroVat: allItemsZeroVat(watchedItems),
    });
  }, [
    initial?.flow,
    defaultFlow,
    customerOptions,
    watchedCustomerId,
    isVatPayer,
    companyDefaults?.country,
    watchedItems,
  ]);

  const grandTotal = useMemo(() => {
    return (watchedItems ?? []).reduce(
      (sum, item) =>
        sum +
        lineTotal(
          Number(item.quantity) || 0,
          Number(item.unitPrice) || 0,
          item.vatRate != null ? Number(item.vatRate) : 0,
        ),
      0,
    );
  }, [watchedItems]);

  const defaultVat = isVatPayer
    ? (companyDefaults?.defaultVatRate ?? 23)
    : 0;

  function addEmptyLine() {
    append({
      description: "",
      unit: "ks",
      quantity: 1,
      unitPrice: 0,
      vatRate: defaultVat,
    });
  }

  function addFromCatalog(item: ServiceCatalogItem) {
    append({
      description: item.description,
      unit: item.unit,
      quantity: 1,
      unitPrice: item.unitPrice,
      vatRate: isVatPayer ? item.vatRate : 0,
    });
  }

  const hotkeys = useAppHotkeys();
  useHotkeys(
    [
      {
        hotkey: hotkeys["invoice.save"],
          callback: () => {
          void handleSubmit(
            (values) => submit(values),
            onInvalid,
          )();
        },
      },
      {
        hotkey: hotkeys["invoice.addLine"],
        callback: () => addEmptyLine(),
      },
      {
        hotkey: hotkeys["invoice.removeEmptyLine"],
        callback: () => {
          const items = watchedItems ?? [];
          if (items.length <= 1) return;
          const last = items[items.length - 1];
          if (last && !String(last.description ?? "").trim()) {
            remove(items.length - 1);
          }
        },
      },
    ],
    { enabled: !readOnly },
  );

  const saveHint = hotkeys["invoice.save"].hotkey
    ? formatForDisplay(hotkeys["invoice.save"].hotkey)
    : null;
  const addLineHint = hotkeys["invoice.addLine"].hotkey
    ? formatForDisplay(hotkeys["invoice.addLine"].hotkey)
    : null;
  const removeLineHint = hotkeys["invoice.removeEmptyLine"].hotkey
    ? formatForDisplay(hotkeys["invoice.removeEmptyLine"].hotkey)
    : null;

  function applyFieldErrors(fieldErrors?: Record<string, string>) {
    if (!fieldErrors) return;
    for (const [key, message] of Object.entries(fieldErrors)) {
      setError(key as keyof InvoiceFormValues, { message });
    }
  }

  function onInvalid(formErrors: typeof errors) {
    const messages: string[] = [];
    if (formErrors.customerId?.message) {
      messages.push(formErrors.customerId.message);
    }
    if (formErrors.items?.message || formErrors.items?.root?.message) {
      messages.push(
        formErrors.items.message ?? formErrors.items.root?.message ?? "",
      );
    }
    const itemErrors = formErrors.items;
    if (itemErrors && Array.isArray(itemErrors)) {
      for (const [index, item] of itemErrors.entries()) {
        if (!item || typeof item !== "object") continue;
        const parts = [
          item.description?.message,
          item.quantity?.message,
          item.unitPrice?.message,
          item.vatRate?.message,
        ].filter(Boolean);
        if (parts.length > 0) {
          messages.push(
            t("lineError", { index: index + 1, details: parts.join(", ") }),
          );
        }
      }
    }
    if (formErrors.bankIban?.message) messages.push(formErrors.bankIban.message);
    if (formErrors.bankBic?.message) messages.push(formErrors.bankBic.message);

    toast.error(
      messages.filter(Boolean)[0] ??
        (defaultFlow === "Received" ? t("requiredSupplier") : t("requiredCustomer")),
    );

    // Scroll first invalid field into view
    const first =
      document.querySelector<HTMLElement>("[aria-invalid=true]") ??
      document.querySelector<HTMLElement>("#items-0-description");
    first?.scrollIntoView({ behavior: "smooth", block: "center" });
    first?.focus?.();
  }

  function submit(values: InvoiceFormValues, status?: "Draft" | "Issued") {
    const payload = {
      ...values,
      items: values.items.map((item) => ({
        ...item,
        vatRate: isVatPayer ? item.vatRate : 0,
      })),
    };

    startTransition(async () => {
      const result = isEdit
        ? await updateInvoiceAction({
            ...payload,
            id: initial!.id,
            expectedUpdatedAt: initial!.updatedAt,
          })
        : await createInvoiceAction({
            ...payload,
            status: status ?? "Draft",
            documentType:
              documentType === "CreditNote" ||
              documentType === "AdvanceTaxDocument"
                ? "Invoice"
                : documentType,
            flow: defaultFlow,
          });

      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("saveFailed"), {
          description:
            defaultFlow === "Received" ? t("checkSupplier") : t("checkCustomer"),
        });
        applyFieldErrors(toFieldErrors(result?.validationErrors));
        return;
      }

      if (isEdit) {
        reset(values);
        toast.success(t("saved"), {
          description: t("savedDescription"),
        });
        router.refresh();
        return;
      }

      const label = documentTypeLabel(documentType, locale);
      toast.success(
        status === "Issued"
          ? t("issuedToast", { label })
          : t("draftToast", { label: label.toLowerCase() }),
        {
          description:
            status === "Issued"
              ? t("issuedHint", { number: result.data.number })
              : t("draftHint"),
        },
      );
      allowLeave();
      router.push(`/invoices/${result.data.id}`);
    });
  }

  const fieldClass = "flex flex-col gap-1.5";

  return (
    <form className="flex flex-col gap-6" noValidate>
      {readOnly ? (
        <p className="panel border-signal/30 bg-signal/5 px-4 py-3 text-sm text-muted-foreground">
          {t("readOnly", {
            status: statusLabelFor(initial!.status, locale),
          })}
        </p>
      ) : null}

      <section className="panel flex flex-col gap-4 p-4">
        <h2 className="font-heading text-sm font-medium">{t("basics")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {!isEdit ? (
            <div className={fieldClass}>
              <Label>{t("documentType")}</Label>
              <Select
                value={documentType}
                onValueChange={(v) =>
                  setDocumentType(v as InvoiceDocumentType)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(
                    [
                      "Invoice",
                      "Proforma",
                      "Quote",
                      "DeliveryNote",
                      "SalesOrder",
                    ] as const
                  ).map((type) => (
                    <SelectItem key={type} value={type}>
                      {documentTypeLabel(type, locale)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[12px] text-muted-foreground">
                {t("seriesHint")}
              </p>
            </div>
          ) : (
            <div className={fieldClass}>
              <Label>{t("documentType")}</Label>
              <p className="text-[14px] font-medium text-ink">
                {documentTypeLabel(initial?.documentType, locale)}
              </p>
            </div>
          )}
          <div className={cn(fieldClass, "sm:col-span-2")}>
            <div className="flex items-center justify-between gap-2">
              <Label>
                {defaultFlow === "Received" ? t("colSupplier") : ti("colCustomer")}
              </Label>
              {!readOnly ? (
                <CreateCustomerDialog
                  trigger={
                    <Button type="button" variant="ghost" size="xs">
                      <PlusIcon className="size-3.5" aria-hidden />
                      {t("newCustomer")}
                    </Button>
                  }
                  onCreated={(customer) => {
                    setCustomerOptions((prev) => {
                      if (prev.some((c) => c.id === customer.id)) return prev;
                      return [
                        ...prev,
                        {
                          id: customer.id,
                          name: customer.name,
                          country: customer.country,
                          icDph: customer.icDph,
                        },
                      ].sort(
                        (a, b) => a.name.localeCompare(b.name, locale),
                      );
                    });
                    setValue("customerId", customer.id, {
                      shouldValidate: true,
                      shouldDirty: true,
                    });
                  }}
                />
              ) : null}
            </div>
            <Controller
              control={control}
              name="customerId"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={readOnly || pending}
                >
                  <SelectTrigger className="w-full" aria-invalid={!!errors.customerId}>
                    <SelectValue
                      placeholder={
                        defaultFlow === "Received"
                          ? t("pickSupplier")
                          : t("pickCustomer")
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {customerOptions.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            <FieldError message={errors.customerId?.message} />
            {reverseCharge ? (
              <div>
                <Badge
                  variant="outline"
                  className="rounded-[4px] text-[11px] font-medium"
                >
                  {ti("reverseChargeBadge")}
                </Badge>
              </div>
            ) : null}
            {isVatPayer && !reverseCharge ? (
              <VatRateHint
                country={
                  customerOptions.find((c) => c.id === watchedCustomerId)?.country
                }
                disabled={readOnly || pending}
                onApply={
                  readOnly
                    ? undefined
                    : (rate) => {
                        (watchedItems ?? []).forEach((_, index) =>
                          setValue(`items.${index}.vatRate`, rate, {
                            shouldDirty: true,
                            shouldValidate: true,
                          }),
                        );
                      }
                }
              />
            ) : null}
          </div>
          <div className={fieldClass}>
            <Label htmlFor="issueDate">{t("issueDate")}</Label>
            <Controller
              control={control}
              name="issueDate"
              render={({ field }) => (
                <DatePicker
                  id="issueDate"
                  value={field.value}
                  disabled={readOnly || pending}
                  placeholder={t("issueDateShort")}
                  onChange={field.onChange}
                />
              )}
            />
            <FieldError message={errors.issueDate?.message} />
          </div>
          <div className={fieldClass}>
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="dueDate">{t("dueDate")}</Label>
              {!readOnly ? (
                <BusinessDayButton
                  from={
                    issueDate
                      ? addDaysIso(
                          issueDate,
                          companyDefaults?.defaultDueDays ?? 14,
                        )
                      : undefined
                  }
                  addDays={0}
                  country={companyDefaults?.country ?? "SK"}
                  onResult={(iso) =>
                    setValue("dueDate", iso, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                />
              ) : null}
            </div>
            <Controller
              control={control}
              name="dueDate"
              render={({ field }) => (
                <DatePicker
                  id="dueDate"
                  value={field.value}
                  disabled={readOnly || pending}
                  placeholder={t("dueDate")}
                  fromDate={watch("issueDate") || undefined}
                  onChange={field.onChange}
                />
              )}
            />
            <FieldError message={errors.dueDate?.message} />
          </div>
          <div className={fieldClass}>
            <Label htmlFor="deliveryDate">{t("deliveryDate")}</Label>
            <Controller
              control={control}
              name="deliveryDate"
              render={({ field }) => (
                <DatePicker
                  id="deliveryDate"
                  value={field.value}
                  disabled={readOnly || pending}
                  placeholder={t("deliveryDateShort")}
                  onChange={field.onChange}
                />
              )}
            />
            <FieldError message={errors.deliveryDate?.message} />
          </div>
          <div className={fieldClass}>
            <Label htmlFor="currency">{t("currency")}</Label>
            <Controller
              control={control}
              name="currency"
              render={({ field }) => (
                <CurrencySelect
                  id="currency"
                  disabled={readOnly || pending}
                  value={field.value || "EUR"}
                  onChange={field.onChange}
                />
              )}
            />
            <FieldError message={errors.currency?.message} />
            <FxRateHint
              currency={currency}
              base="EUR"
              date={issueDate || undefined}
            />
          </div>
        </div>
      </section>

      <section className="panel flex flex-col gap-4 p-4">
        <h2 className="font-heading text-sm font-medium">{t("payment")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className={fieldClass}>
            <Label htmlFor="variableSymbol">{t("variableSymbol")}</Label>
            <Input
              id="variableSymbol"
              className="data-num"
              disabled={readOnly || pending}
              {...register("variableSymbol")}
            />
            <FieldError message={errors.variableSymbol?.message} />
          </div>
          <div className={fieldClass}>
            <Label htmlFor="constantSymbol">{t("constantSymbol")}</Label>
            <Input
              id="constantSymbol"
              className="data-num"
              disabled={readOnly || pending}
              {...register("constantSymbol")}
            />
            <FieldError message={errors.constantSymbol?.message} />
          </div>
          <div className={fieldClass}>
            <Label htmlFor="specificSymbol">{t("specificSymbol")}</Label>
            <Input
              id="specificSymbol"
              className="data-num"
              disabled={readOnly || pending}
              {...register("specificSymbol")}
            />
            <FieldError message={errors.specificSymbol?.message} />
          </div>
          <div className={fieldClass}>
            <Label htmlFor="paymentMethod">{t("paymentMethod")}</Label>
            <Controller
              control={control}
              name="paymentMethod"
              render={({ field }) => (
                <PaymentMethodSelect
                  id="paymentMethod"
                  disabled={readOnly || pending}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            <FieldError message={errors.paymentMethod?.message} />
          </div>
          <div className={cn(fieldClass, "sm:col-span-2")}>
            <Label htmlFor="bankIban">IBAN</Label>
            <IbanLookupField
              id="bankIban"
              register={register("bankIban")}
              value={bankIban ?? ""}
              disabled={readOnly || pending}
              aria-invalid={!!errors.bankIban}
              onResolved={(data) => {
                const opts = { shouldDirty: true, shouldValidate: true } as const;
                setValue("bankIban", data.iban, opts);
                if (data.bic) setValue("bankBic", data.bic, opts);
              }}
            />
            <FieldError message={errors.bankIban?.message} />
          </div>
          <div className={fieldClass}>
            <Label htmlFor="bankBic">BIC</Label>
            <Input
              id="bankBic"
              className="data-num text-sm"
              disabled={readOnly || pending}
              {...register("bankBic")}
            />
            <FieldError message={errors.bankBic?.message} />
          </div>
        </div>
      </section>

      <section className="panel flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-sm font-medium">{t("items")}</h2>
            <p className="mt-0.5 text-[11px] text-faint">{t("mathExprHint")}</p>
            {!readOnly && (saveHint || addLineHint || removeLineHint) ? (
              <p className="mt-0.5 text-[11px] text-faint">
                {[
                  saveHint ? `${saveHint} ${t("shortcutSave")}` : null,
                  addLineHint ? `${addLineHint} ${t("shortcutAddLine")}` : null,
                  removeLineHint
                    ? `${removeLineHint} ${t("shortcutRemoveEmpty")}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            ) : null}
          </div>
          {!readOnly ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {catalogItems.length > 0 ? (
                <CatalogPicker
                  disabled={pending}
                  currency={currency}
                  isVatPayer={isVatPayer}
                  items={catalogItems}
                  onPick={addFromCatalog}
                />
              ) : null}
              <LineTemplatesMenu
                disabled={pending}
                currency={currency}
                onApply={(t) =>
                  append({
                    description: t.description,
                    unit: t.unit,
                    quantity: 1,
                    unitPrice: t.unitPrice,
                    vatRate: isVatPayer ? t.vatRate : 0,
                  })
                }
                onSaveFromLine={() => {
                  const items = watchedItems ?? [];
                  const last = items[items.length - 1];
                  if (!last) return null;
                  return {
                    description: String(last.description ?? ""),
                    unit: String(last.unit ?? "ks"),
                    unitPrice: Number(last.unitPrice) || 0,
                    vatRate:
                      last.vatRate != null ? Number(last.vatRate) : defaultVat,
                  };
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={addEmptyLine}
              >
                <PlusIcon />
                {t("addItem")}
              </Button>
            </div>
          ) : null}
        </div>

        <FieldError message={errors.items?.message ?? errors.items?.root?.message} />

        <div className="flex flex-col gap-3">
          {fields.map((field, index) => (
            <div
              key={field.id}
              className="grid gap-3 border border-border bg-background/50 p-3 sm:grid-cols-12"
            >
              <div className={cn(fieldClass, "sm:col-span-5")}>
                <Label htmlFor={`items.${index}.description`}>{t("lineDescription")}</Label>
                <Input
                  id={
                    index === 0
                      ? "items-0-description"
                      : `items.${index}.description`
                  }
                  disabled={readOnly || pending}
                  {...register(`items.${index}.description`)}
                />
                <FieldError message={errors.items?.[index]?.description?.message} />
              </div>
              <div className={cn(fieldClass, "sm:col-span-1")}>
                <Label htmlFor={`items.${index}.unit`}>{t("unitShort")}</Label>
                <Input
                  id={`items.${index}.unit`}
                  disabled={readOnly || pending}
                  {...register(`items.${index}.unit`)}
                />
              </div>
              <div className={cn(fieldClass, "sm:col-span-2")}>
                <Label htmlFor={`items.${index}.quantity`}>{t("qty")}</Label>
                <Controller
                  control={control}
                  name={`items.${index}.quantity`}
                  render={({ field }) => (
                    <MathExprInput
                      id={`items.${index}.quantity`}
                      disabled={readOnly || pending}
                      displayDecimals={4}
                      evalOptions={{ min: 0, decimals: 4 }}
                      value={field.value as number}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      title={t("mathExprHint")}
                    />
                  )}
                />
                <FieldError message={errors.items?.[index]?.quantity?.message} />
              </div>
              <div className={cn(fieldClass, "sm:col-span-2")}>
                <Label htmlFor={`items.${index}.unitPrice`}>{t("unitPrice")}</Label>
                <Controller
                  control={control}
                  name={`items.${index}.unitPrice`}
                  render={({ field }) => (
                    <MathExprInput
                      id={`items.${index}.unitPrice`}
                      disabled={readOnly || pending}
                      displayDecimals={2}
                      evalOptions={{ min: 0, decimals: 2 }}
                      value={field.value as number}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      title={t("mathExprHint")}
                    />
                  )}
                />
                <FieldError message={errors.items?.[index]?.unitPrice?.message} />
              </div>
              {isVatPayer ? (
                <div className={cn(fieldClass, "sm:col-span-1")}>
                  <Label htmlFor={`items.${index}.vatRate`}>{t("vatShort")}</Label>
                  <Controller
                    control={control}
                    name={`items.${index}.vatRate`}
                    render={({ field }) => (
                      <MathExprInput
                        id={`items.${index}.vatRate`}
                        disabled={readOnly || pending}
                        displayDecimals={2}
                        evalOptions={{ min: 0, max: 100, decimals: 2 }}
                        value={field.value as number}
                        onValueChange={field.onChange}
                        onBlur={field.onBlur}
                        title={t("mathExprHint")}
                      />
                    )}
                  />
                </div>
              ) : null}
              <div
                className={cn(
                  "flex items-end justify-between gap-2 sm:flex-col sm:items-stretch",
                  isVatPayer ? "sm:col-span-1" : "sm:col-span-2",
                )}
              >
                <p className="data-num text-right text-sm font-medium text-signal sm:text-left">
                  {formatMoney(
                    lineTotal(
                      Number(watchedItems?.[index]?.quantity) || 0,
                      Number(watchedItems?.[index]?.unitPrice) || 0,
                      watchedItems?.[index]?.vatRate != null
                        ? Number(watchedItems[index].vatRate)
                        : 0,
                    ),
                    currency,
                    locale,
                  )}
                </p>
                {!readOnly && fields.length > 1 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={pending}
                    aria-label={t("removeItem")}
                    onClick={() => remove(index)}
                  >
                    <Trash2Icon className="text-destructive" />
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </div>

        <div className="ledger-strip justify-end border-b-0 pb-0">
          <span>{isVatPayer ? t("totalWithVat") : t("grandTotal")}</span>
          <span className="data-num text-base font-semibold text-signal">
            {formatMoney(grandTotal, currency, locale)}
          </span>
        </div>
        {!isVatPayer ? (
          <p className="text-[12px] text-muted-foreground">{t("notVatPayer")}</p>
        ) : null}
      </section>

      <section className="panel flex flex-col gap-4 p-4">
        <h2 className="font-heading text-sm font-medium">{t("notes")}</h2>
        <Textarea
          rows={4}
          disabled={readOnly || pending}
          {...register("notes")}
        />
        <FieldError message={errors.notes?.message} />
      </section>

      {!readOnly ? (
        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          {isEdit ? (
            <Button
              type="button"
              disabled={pending}
              onClick={handleSubmit((values) => submit(values), onInvalid)}
            >
              {t("saveDraft")}
            </Button>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={handleSubmit(
                  (values) => submit(values, "Draft"),
                  onInvalid,
                )}
              >
                {t("saveDraft")}
              </Button>
              <Button
                type="button"
                disabled={pending}
                onClick={handleSubmit(
                  (values) => submit(values, "Issued"),
                  onInvalid,
                )}
              >
                {t("createAndIssue")}
              </Button>
            </>
          )}
        </div>
      ) : null}
    </form>
  );
}
