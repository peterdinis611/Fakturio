"use client";

import { Download, FileSpreadsheet } from "@/shared/icons";
import { useTranslations } from "next-intl";
import {
  customersExportHref,
  customersPdfExportHref,
} from "@/shared/lib/exports";
import { Button } from "@/shared/ui/button";

export function CustomersExportButton() {
  const t = useTranslations("Customers");

  return (
    <>
      <Button asChild variant="outline" size="sm">
        <a href={customersExportHref()} download>
          <FileSpreadsheet className="size-3.5" aria-hidden />
          {t("exportExcel")}
        </a>
      </Button>
      <Button asChild variant="outline" size="sm">
        <a href={customersPdfExportHref()} download>
          <Download className="size-3.5" aria-hidden />
          {t("exportPdf")}
        </a>
      </Button>
    </>
  );
}
