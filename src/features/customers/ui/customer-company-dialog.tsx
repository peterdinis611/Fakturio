"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { lookupRegistryAction } from "@/features/registry/api/registry";
import type { Customer, RegistryCompany } from "@/shared/api/types";
import { actionErrorMessage } from "@/shared/lib/action-utils";
import { emptyDash } from "@/shared/lib/format";
import { isValidIco, normalizeIco } from "@/shared/lib/validations/sk";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Spinner } from "@/shared/ui/spinner";

type Props = {
  customer: Customer | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-[11px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
        {label}
      </dt>
      <dd className="text-[13px] text-ink">{value}</dd>
    </div>
  );
}

export function CustomerCompanyDialog({
  customer,
  open,
  onOpenChange,
}: Props) {
  const t = useTranslations("Customers");
  const [pending, startTransition] = useTransition();
  const [registry, setRegistry] = useState<RegistryCompany | null>(null);
  const [registryError, setRegistryError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !customer?.ico) {
      setRegistry(null);
      setRegistryError(null);
      return;
    }

    const country = (customer.country || "SK").toUpperCase();
    const ico = normalizeIco(customer.ico);
    if ((country !== "SK" && country !== "CZ") || !isValidIco(ico)) {
      setRegistry(null);
      setRegistryError(t("companyDialogRegistryUnsupported"));
      return;
    }

    let cancelled = false;
    setRegistry(null);
    setRegistryError(null);
    startTransition(async () => {
      const result = await lookupRegistryAction({ country, ico });
      if (cancelled) return;
      if (!result?.data) {
        setRegistryError(
          actionErrorMessage(result ?? {}) ?? t("companyDialogRegistryFailed"),
        );
        return;
      }
      setRegistry(result.data);
    });

    return () => {
      cancelled = true;
    };
  }, [open, customer?.ico, customer?.country, t]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {registry?.name || customer?.name || t("companyDialogTitle")}
          </DialogTitle>
          <DialogDescription>
            {t("companyDialogDescription", {
              ico: customer?.ico ? normalizeIco(customer.ico) : "—",
            })}
          </DialogDescription>
        </DialogHeader>

        {customer ? (
          <div className="grid gap-5">
            <section className="grid gap-3 sm:grid-cols-2">
              <Field label={t("colName")} value={customer.name} />
              <Field
                label={t("colIco")}
                value={emptyDash(customer.ico)}
              />
              <Field label={t("colDic")} value={emptyDash(customer.dic)} />
              <Field
                label={t("colIcDph")}
                value={emptyDash(customer.icDph)}
              />
              <Field label={t("colEmail")} value={emptyDash(customer.email)} />
              <Field
                label={t("colPhone")}
                value={emptyDash(customer.phone)}
              />
              <Field
                label={t("colAddress")}
                value={[
                  customer.street,
                  [customer.postalCode, customer.city]
                    .filter(Boolean)
                    .join(" "),
                  customer.country,
                ]
                  .filter(Boolean)
                  .join(", ") || "—"}
              />
              <Field
                label={t("colInvoices")}
                value={String(customer.invoiceCount)}
              />
            </section>

            <section className="border-t border-border pt-4">
              <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
                {t("companyDialogRegistry")}
              </p>
              {pending ? (
                <Spinner size="sm" label={t("companyDialogLoading")} />
              ) : registry ? (
                <dl className="grid gap-3 sm:grid-cols-2">
                  <Field label={t("colName")} value={registry.name} />
                  <Field
                    label={t("companyDialogSource")}
                    value={registry.source}
                  />
                  <Field
                    label={t("colLegalForm")}
                    value={emptyDash(registry.legalForm)}
                  />
                  <Field
                    label={t("colIcDph")}
                    value={emptyDash(registry.icDph)}
                  />
                  <Field
                    label={t("colAddress")}
                    value={[
                      registry.street,
                      [registry.postalCode, registry.city]
                        .filter(Boolean)
                        .join(" "),
                      registry.countryCode,
                    ]
                      .filter(Boolean)
                      .join(", ") || "—"}
                  />
                  <Field
                    label={t("colVatPayer")}
                    value={
                      registry.isVatPayer == null
                        ? "—"
                        : registry.isVatPayer
                          ? t("vatYes")
                          : t("vatNo")
                    }
                  />
                </dl>
              ) : (
                <p className="text-[13px] text-muted-foreground">
                  {registryError ?? t("companyDialogRegistryEmpty")}
                </p>
              )}
            </section>
          </div>
        ) : null}

        <DialogFooter>
          {customer ? (
            <Button asChild variant="outline" size="sm">
              <Link href={`/customers/${customer.id}`}>
                {t("companyDialogOpen")}
              </Link>
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            {t("companyDialogClose")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
