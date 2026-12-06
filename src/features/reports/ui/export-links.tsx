"use client";

import { Download, Package } from "@/shared/icons";
import { useTranslations } from "next-intl";
import { CsvPreview } from "@/widgets/preview/csv-preview";
import { XmlPreview } from "@/widgets/preview/xml-preview";
import { Button } from "@/shared/ui/button";
import {
  accountantPackHref,
  edaneKontrolnyVykazHref,
  invoicesExportHref,
  kontrolnyVykazHref,
  moneyS3ExportHref,
  omegaExportHref,
  pohodaExportHref,
  suhrnnyVykazHref,
  vatExportHref,
} from "@/shared/lib/exports";

export function ReportExportLinks({
  from,
  to,
}: {
  from?: string;
  to?: string;
}) {
  const t = useTranslations("Reports");
  const range = { from, to };
  const invoicesHref = invoicesExportHref(range);
  const vatHref = vatExportHref(range);
  const moneyHref = moneyS3ExportHref(range);
  const pohodaHref = pohodaExportHref(range);
  const omegaHref = omegaExportHref(range);
  const packHref = accountantPackHref(range);
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const edaneHref = edaneKontrolnyVykazHref(year, month);
  const kvHref = kontrolnyVykazHref(year, month);
  const svHref = suhrnnyVykazHref(year, month);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button asChild size="sm">
          <a href={packHref} download>
            <Package className="size-3.5" aria-hidden />
            {t("accountantPack")}
          </a>
        </Button>
        <XmlPreview
          href={moneyHref}
          title={t("xmlPreviewTitle")}
          description={t("moneyXmlHint")}
          fileName="money-s3.xml"
          triggerLabel={t("moneyXml")}
          triggerVariant="secondary"
        />
        <Button asChild variant="ghost" size="sm">
          <a href={moneyHref} download>
            <Download className="size-3.5" aria-hidden />
            Money S3
          </a>
        </Button>
        <XmlPreview
          href={pohodaHref}
          title={t("pohodaXmlTitle")}
          description={t("pohodaXmlHint")}
          fileName="pohoda.xml"
          triggerLabel={t("pohodaXml")}
          triggerVariant="secondary"
        />
        <Button asChild variant="ghost" size="sm">
          <a href={pohodaHref} download>
            <Download className="size-3.5" aria-hidden />
            Pohoda
          </a>
        </Button>
        <XmlPreview
          href={omegaHref}
          title={t("omegaXmlTitle")}
          description={t("omegaXmlHint")}
          fileName="omega.xml"
          triggerLabel={t("omegaXml")}
          triggerVariant="secondary"
        />
        <Button asChild variant="ghost" size="sm">
          <a href={omegaHref} download>
            <Download className="size-3.5" aria-hidden />
            Omega
          </a>
        </Button>
        <p className="w-full text-[12px] text-muted-foreground sm:ml-1 sm:w-auto">
          {t("accountantPackHint")}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button asChild variant="secondary" size="sm">
          <a href={edaneHref} download>
            <Download className="size-3.5" aria-hidden />
            {t("edaneKv")}
          </a>
        </Button>
        <Button asChild variant="ghost" size="sm">
          <a href={kvHref} download>
            <Download className="size-3.5" aria-hidden />
            {t("kontrolnyVykaz")}
          </a>
        </Button>
        <Button asChild variant="ghost" size="sm">
          <a href={svHref} download>
            <Download className="size-3.5" aria-hidden />
            {t("suhrnnyVykaz")}
          </a>
        </Button>
        <p className="w-full text-[12px] text-muted-foreground sm:ml-1 sm:w-auto">
          {t("vatReturnsHint")}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <CsvPreview
          href={invoicesHref}
          downloadHref={invoicesHref}
          title={t("csvPreview")}
          description={t("invoicesCsvHint")}
          triggerLabel={t("invoices")}
        />
        <Button asChild variant="ghost" size="sm">
          <a href={invoicesHref} download>
            <Download className="size-3.5" aria-hidden />
            CSV
          </a>
        </Button>
        <span className="mx-0.5 hidden h-4 w-px bg-rule sm:inline" aria-hidden />
        <CsvPreview
          href={vatHref}
          downloadHref={vatHref}
          title={t("csvPreview")}
          description={t("vatCsvHint")}
          triggerLabel={t("vatByRate")}
        />
        <Button asChild variant="ghost" size="sm">
          <a href={vatHref} download>
            <Download className="size-3.5" aria-hidden />
            CSV
          </a>
        </Button>
      </div>
    </div>
  );
}
