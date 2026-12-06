"use client";

import { useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { toast } from "@/shared/toast";
import {
  createServiceAction,
  updateServiceAction,
} from "@/features/services/api/services";
import type { ServiceCatalogItem } from "@/shared/api/types";
import { actionErrorMessage, toFieldErrors } from "@/shared/lib/action-utils";
import {
  serviceCatalogSchema,
  type ServiceCatalogFormInput,
  type ServiceCatalogFormValues,
} from "@/entities/service/model/schema";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { MathExprInput } from "@/shared/ui/math-expr-input";
import { Checkbox } from "@/shared/ui/checkbox";

type Props = {
  initial?: ServiceCatalogItem | null;
  isVatPayer: boolean;
  defaultVatRate: number;
  onDone?: () => void;
};

export function ServiceCatalogForm({
  initial,
  isVatPayer,
  defaultVatRate,
  onDone,
}: Props) {
  const t = useTranslations("Services");
  const [pending, startTransition] = useTransition();
  const isEdit = Boolean(initial?.id);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    setError,
    formState: { errors },
  } = useForm<ServiceCatalogFormInput, unknown, ServiceCatalogFormValues>({
    resolver: zodResolver(serviceCatalogSchema),
    defaultValues: {
      description: initial?.description ?? "",
      unit: initial?.unit ?? "ks",
      unitPrice: initial?.unitPrice ?? 0,
      vatRate: isVatPayer
        ? (initial?.vatRate ?? defaultVatRate)
        : 0,
      isActive: initial?.isActive ?? true,
      sortOrder: initial?.sortOrder ?? 0,
    },
  });

  const isActive = watch("isActive");

  function submit(values: ServiceCatalogFormValues) {
    startTransition(async () => {
      const payload = {
        ...values,
        vatRate: isVatPayer ? values.vatRate : 0,
      };
      const result = isEdit
        ? await updateServiceAction({ ...payload, id: initial!.id })
        : await createServiceAction(payload);

      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("save"));
        const fieldErrors = toFieldErrors(result?.validationErrors);
        if (fieldErrors) {
          for (const [key, message] of Object.entries(fieldErrors)) {
            setError(key as keyof ServiceCatalogFormValues, { message });
          }
        }
        return;
      }

      toast.success(isEdit ? t("updated") : t("added"));
      onDone?.();
    });
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(submit)}
      noValidate
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="description">{t("descriptionLabel")}</Label>
        <Input id="description" disabled={pending} {...register("description")} />
        {errors.description ? (
          <p className="text-xs text-destructive">{errors.description.message}</p>
        ) : null}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="unit">{t("unit")}</Label>
          <Input id="unit" disabled={pending} {...register("unit")} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="unitPrice">{t("price")}</Label>
          <Controller
            control={control}
            name="unitPrice"
            render={({ field }) => (
              <MathExprInput
                id="unitPrice"
                disabled={pending}
                displayDecimals={2}
                evalOptions={{ min: 0, decimals: 2 }}
                value={field.value as number}
                onValueChange={field.onChange}
                onBlur={field.onBlur}
                title={t("mathExprHint")}
              />
            )}
          />
          <p className="text-[11px] text-muted-foreground">{t("mathExprHint")}</p>
        </div>
        {isVatPayer ? (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="vatRate">{t("vat")}</Label>
            <Controller
              control={control}
              name="vatRate"
              render={({ field }) => (
                <MathExprInput
                  id="vatRate"
                  disabled={pending}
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
      </div>
      <div className="flex items-center gap-2.5">
        <Checkbox
          id="isActive"
          checked={isActive}
          onCheckedChange={(checked) =>
            setValue("isActive", checked === true)
          }
        />
        <Label htmlFor="isActive" className="font-normal">
          {t("active")}
        </Label>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={pending}>
          {isEdit ? t("save") : t("add")}
        </Button>
      </div>
    </form>
  );
}
