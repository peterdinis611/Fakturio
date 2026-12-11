"use client";

import { useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import {
  generateMfEinvoiceKeyAction,
  getCompanyEInvoiceAction,
  updateCompanyEInvoiceAction,
} from "@/features/company/api/company";
import type { CompanyEInvoiceSettings } from "@/shared/api/types";
import { actionErrorMessage } from "@/shared/lib/action-utils";
import { toast } from "@/shared/toast";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Spinner } from "@/shared/ui/spinner";

export function EInvoiceSettings() {
  const t = useTranslations("Company");
  const [pending, startTransition] = useTransition();
  const [settings, setSettings] = useState<CompanyEInvoiceSettings | null>(null);
  const [userId, setUserId] = useState("");
  const [pem, setPem] = useState("");
  const [publicPem, setPublicPem] = useState("");
  const [useDev, setUseDev] = useState(true);
  const [peppolId, setPeppolId] = useState("");
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");

  useEffect(() => {
    startTransition(async () => {
      const result = await getCompanyEInvoiceAction();
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("einvoiceLoadFailed"));
        return;
      }
      apply(result.data);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function apply(data: CompanyEInvoiceSettings) {
    setSettings(data);
    setUserId(data.mfEinvoiceUserId?.toString() ?? "");
    setUseDev(data.mfEinvoiceUseDev);
    setPeppolId(data.peppolParticipantId ?? "");
    setClientId(data.peppolClientId ?? "");
    setPem("");
    setClientSecret("");
  }

  function generateKey() {
    startTransition(async () => {
      const result = await generateMfEinvoiceKeyAction();
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("einvoiceKeyFailed"));
        return;
      }
      setPem(result.data.privateKeyPem);
      setPublicPem(result.data.publicKeyPem);
      toast.success(t("einvoiceKeyGenerated"));
    });
  }

  async function copyPublic() {
    if (!publicPem) return;
    try {
      await navigator.clipboard.writeText(publicPem);
      toast.success(t("einvoicePublicCopied"));
    } catch {
      toast.error(t("einvoicePublicCopyFailed"));
    }
  }

  function save() {
    startTransition(async () => {
      const result = await updateCompanyEInvoiceAction({
        mfEinvoiceUserId: userId.trim() ? Number(userId) : null,
        mfEinvoicePrivateKeyPem: pem.trim() || undefined,
        mfEinvoiceUseDev: useDev,
        peppolParticipantId: peppolId.trim() || null,
        peppolClientId: clientId.trim() || null,
        peppolClientSecret: clientSecret.trim() || undefined,
      });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("einvoiceSaveFailed"));
        return;
      }
      apply(result.data);
      toast.success(t("einvoiceSaved"));
    });
  }

  if (!settings) {
    return (
      <section className="panel mt-8 space-y-3 px-5 py-4">
        <h2 className="text-[16px] font-medium text-ink">{t("einvoiceTitle")}</h2>
        <Spinner size="sm" label={t("einvoiceLoading")} />
      </section>
    );
  }

  if (!settings.featureEnabled) {
    return (
      <section className="panel mt-8 space-y-2 px-5 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[16px] font-medium text-ink">{t("einvoiceTitle")}</h2>
          <span className="rounded-[4px] border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground">
            {t("einvoiceComingSoonBadge")}
          </span>
        </div>
        <p className="text-[13px] text-muted-foreground">
          {settings.comingSoonMessage || t("einvoiceComingSoonBody")}
        </p>
        <p className="text-[12px] text-muted-foreground">{t("einvoiceComingSoonHint")}</p>
      </section>
    );
  }

  return (
    <section className="panel mt-8 space-y-4 px-5 py-4">
      <div>
        <h2 className="text-[16px] font-medium text-ink">{t("einvoiceTitle")}</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">{t("einvoiceHint")}</p>
      </div>

      <ol className="list-decimal space-y-1 pl-5 text-[12px] text-muted-foreground">
        <li>{t("einvoiceStep1")}</li>
        <li>{t("einvoiceStep2")}</li>
        <li>{t("einvoiceStep3")}</li>
        <li>{t("einvoiceStep4")}</li>
      </ol>

      <p className="text-[12px] text-muted-foreground">
        MF: {settings.mfReady ? t("einvoiceReady") : t("einvoiceNotReady")}
        {" · "}
        Peppol ID: {settings.peppolReady ? t("einvoiceReady") : t("einvoiceNotReady")}
        {" · "}
        Send:{" "}
        {settings.peppolSendConfigured
          ? settings.peppolSendMode
          : t("einvoicePeppolSendOff")}
        {settings.hasMfPrivateKey ? ` · ${t("einvoiceHasKey")}` : ""}
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="mf-user-id">{t("einvoiceUserId")}</Label>
          <Input
            id="mf-user-id"
            className="data-num"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            placeholder="12345"
          />
          <p className="mt-1 text-[11px] text-muted-foreground">{t("einvoiceUserIdHint")}</p>
        </div>
        <div className="flex items-end gap-2">
          <label className="flex items-center gap-2 text-[13px]">
            <input
              type="checkbox"
              checked={useDev}
              onChange={(e) => setUseDev(e.target.checked)}
            />
            {t("einvoiceUseDev")}
          </label>
        </div>
        <div className="sm:col-span-2 flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" disabled={pending} onClick={generateKey}>
            {t("einvoiceGenerateKey")}
          </Button>
          {publicPem ? (
            <Button type="button" variant="outline" size="sm" onClick={copyPublic}>
              {t("einvoiceCopyPublic")}
            </Button>
          ) : null}
        </div>
        {publicPem ? (
          <div className="sm:col-span-2">
            <Label htmlFor="mf-public">{t("einvoicePublicPem")}</Label>
            <textarea
              id="mf-public"
              readOnly
              className="min-h-[80px] w-full rounded-md border border-border bg-transparent px-3 py-2 font-mono text-[12px]"
              value={publicPem}
            />
            <p className="mt-1 text-[11px] text-muted-foreground">{t("einvoicePublicHint")}</p>
          </div>
        ) : null}
        <div className="sm:col-span-2">
          <Label htmlFor="mf-pem">{t("einvoicePem")}</Label>
          <textarea
            id="mf-pem"
            className="min-h-[100px] w-full rounded-md border border-border bg-transparent px-3 py-2 font-mono text-[12px]"
            value={pem}
            onChange={(e) => setPem(e.target.value)}
            placeholder="-----BEGIN PRIVATE KEY-----"
          />
          <p className="mt-1 text-[11px] text-muted-foreground">{t("einvoicePemHint")}</p>
        </div>
        <div>
          <Label htmlFor="peppol-pid">{t("einvoicePeppolId")}</Label>
          <Input
            id="peppol-pid"
            value={peppolId}
            onChange={(e) => setPeppolId(e.target.value)}
            placeholder="0245:1234567890"
          />
          <p className="mt-1 text-[11px] text-muted-foreground">{t("einvoicePeppolIdHint")}</p>
        </div>
        <div>
          <Label htmlFor="peppol-client">{t("einvoicePeppolClient")}</Label>
          <Input
            id="peppol-client"
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="peppol-secret">{t("einvoicePeppolSecret")}</Label>
          <Input
            id="peppol-secret"
            type="password"
            value={clientSecret}
            onChange={(e) => setClientSecret(e.target.value)}
            autoComplete="off"
          />
        </div>
      </div>

      <Button type="button" onClick={save} disabled={pending}>
        {pending ? <Spinner size="sm" label={t("saving")} /> : t("einvoiceSave")}
      </Button>
    </section>
  );
}
