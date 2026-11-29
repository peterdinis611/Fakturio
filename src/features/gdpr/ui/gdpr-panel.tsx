"use client";

import { useState, useTransition } from "react";
import { Building2, Download, LogOut, Trash2 } from "@/shared/icons";
import { useTranslations } from "next-intl";
import { toast } from "@/shared/toast";
import {
  deleteAccountAction,
  eraseCompanyAction,
  leaveCompanyAction,
} from "@/features/gdpr/api/gdpr";
import { actionErrorMessage } from "@/shared/lib/action-utils";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { useRouter } from "@/i18n/navigation";

type DangerSection = "leave" | "erase" | "delete" | null;

export function GdprPanel() {
  const t = useTranslations("Profile");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [open, setOpen] = useState<DangerSection>(null);

  function resetForm() {
    setPassword("");
    setConfirmation("");
  }

  function closeSection() {
    setOpen(null);
    resetForm();
  }

  function exportData() {
    window.location.href = "/api/gdpr/export";
  }

  function runLeave() {
    startTransition(async () => {
      const result = await leaveCompanyAction({ password });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("gdprLeaveFailed"));
        return;
      }
      toast.success(t("gdprLeft"));
      router.push("/sign-in");
      router.refresh();
    });
  }

  function runErase() {
    startTransition(async () => {
      const result = await eraseCompanyAction({ password, confirmation });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("gdprEraseFailed"));
        return;
      }
      toast.success(t("gdprErased"));
      router.push("/sign-in");
      router.refresh();
    });
  }

  function runDelete() {
    startTransition(async () => {
      const result = await deleteAccountAction({ password, confirmation });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("gdprDeleteFailed"));
        return;
      }
      toast.success(t("gdprDeleted"));
      router.push("/sign-in");
      router.refresh();
    });
  }

  function PasswordField({ id }: { id: string }) {
    return (
      <div className="space-y-1.5">
        <Label htmlFor={id}>{t("currentPassword")}</Label>
        <Input
          id={id}
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
    );
  }

  function ConfirmField({ id }: { id: string }) {
    return (
      <div className="space-y-1.5">
        <Label htmlFor={id}>{t("gdprConfirmLabel")}</Label>
        <Input
          id={id}
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          placeholder="ZMAZAT"
          autoComplete="off"
        />
      </div>
    );
  }

  return (
    <div id="gdpr" className="space-y-5 scroll-mt-24">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-[13px] text-ink">{t("gdprExportTitle")}</p>
          <p className="mt-1 text-[12px] text-muted-foreground">
            {t("gdprExportHint")}
          </p>
        </div>
        <Button type="button" variant="secondary" onClick={exportData}>
          <Download className="size-3.5" aria-hidden />
          {t("gdprExport")}
        </Button>
      </div>

      <div className="border-t border-rule pt-5">
        <p className="text-[13px] text-ink">{t("gdprLeaveTitle")}</p>
        <p className="mt-1 text-[12px] text-muted-foreground">
          {t("gdprLeaveHint")}
        </p>

        {open !== "leave" ? (
          <Button
            type="button"
            variant="outline"
            className="mt-3"
            onClick={() => {
              setOpen("leave");
              resetForm();
            }}
          >
            <LogOut className="size-3.5" aria-hidden />
            {t("gdprLeaveStart")}
          </Button>
        ) : (
          <div className="mt-3 space-y-3 rounded-[4px] border border-border bg-raised/20 p-3">
            <PasswordField id="gdpr-leave-password" />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={pending || !password}
                onClick={runLeave}
              >
                {pending ? t("gdprLeaving") : t("gdprLeaveConfirm")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={pending}
                onClick={closeSection}
              >
                {t("gdprCancel")}
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-rule pt-5">
        <p className="text-[13px] text-ink">{t("gdprEraseTitle")}</p>
        <p className="mt-1 text-[12px] text-muted-foreground">
          {t("gdprEraseHint")}
        </p>

        {open !== "erase" ? (
          <Button
            type="button"
            variant="outline"
            className="mt-3 border-destructive/40 text-destructive hover:bg-destructive/5"
            onClick={() => {
              setOpen("erase");
              resetForm();
            }}
          >
            <Building2 className="size-3.5" aria-hidden />
            {t("gdprEraseStart")}
          </Button>
        ) : (
          <div className="mt-3 space-y-3 rounded-[4px] border border-destructive/25 bg-destructive/[0.03] p-3">
            <PasswordField id="gdpr-erase-password" />
            <ConfirmField id="gdpr-erase-confirm" />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="destructive"
                disabled={pending || !password || !confirmation}
                onClick={runErase}
              >
                {pending ? t("gdprErasing") : t("gdprEraseConfirm")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={pending}
                onClick={closeSection}
              >
                {t("gdprCancel")}
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-rule pt-5">
        <p className="text-[13px] text-ink">{t("gdprDeleteTitle")}</p>
        <p className="mt-1 text-[12px] text-muted-foreground">
          {t("gdprDeleteHint")}
        </p>

        {open !== "delete" ? (
          <Button
            type="button"
            variant="outline"
            className="mt-3 border-destructive/40 text-destructive hover:bg-destructive/5"
            onClick={() => {
              setOpen("delete");
              resetForm();
            }}
          >
            <Trash2 className="size-3.5" aria-hidden />
            {t("gdprDeleteStart")}
          </Button>
        ) : (
          <div className="mt-3 space-y-3 rounded-[4px] border border-destructive/25 bg-destructive/[0.03] p-3">
            <PasswordField id="gdpr-password" />
            <ConfirmField id="gdpr-confirm" />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="destructive"
                disabled={pending || !password || !confirmation}
                onClick={runDelete}
              >
                {pending ? t("gdprDeleting") : t("gdprDeleteConfirm")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={pending}
                onClick={closeSection}
              >
                {t("gdprCancel")}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
