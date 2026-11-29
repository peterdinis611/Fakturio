"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "@/shared/toast";
import { acceptInviteAction } from "@/features/company/api/invites";
import type { CompanyInvitePreview } from "@/shared/api/types";
import { actionErrorMessage } from "@/shared/lib/action-utils";
import { formatDate } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Spinner } from "@/shared/ui/spinner";
import { useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

type Props = {
  token: string;
  preview: CompanyInvitePreview;
};

export function InviteAcceptForm({ token, preview }: Props) {
  const t = useTranslations("Invite");
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const blocked = preview.expired || preview.alreadyAccepted;
  const needsRegister = !preview.userExists;

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (blocked) return;
    setError(null);

    startTransition(async () => {
      const result = await acceptInviteAction({
        token,
        password: needsRegister ? password : undefined,
        firstName: needsRegister ? firstName : undefined,
        lastName: needsRegister ? lastName : undefined,
      });
      if (!result?.data) {
        const message =
          actionErrorMessage(result ?? {}) ?? t("acceptFailed");
        setError(message);
        toast.error(message);
        return;
      }
      toast.success(t("accepted"));
      router.push("/dashboard");
      router.refresh();
    });
  }

  if (preview.alreadyAccepted) {
    return (
      <div className="space-y-3">
        <p className="text-[14px] text-ink">{t("alreadyAccepted")}</p>
        <Button type="button" onClick={() => router.push("/sign-in")}>
          {t("goSignIn")}
        </Button>
      </div>
    );
  }

  if (preview.expired) {
    return (
      <div className="space-y-3">
        <p className="text-[14px] text-ink">{t("expired")}</p>
        <Button type="button" variant="secondary" onClick={() => router.push("/")}>
          {t("goHome")}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-1 rounded-[4px] border border-border bg-raised/25 px-3 py-2.5">
        <p className="text-[15px] font-medium text-ink">{preview.companyName}</p>
        <p className="text-[12px] text-muted-foreground">
          {preview.email}
          {" · "}
          {preview.role === "Admin" ? t("roleAdmin") : t("roleMember")}
        </p>
        <p className="data-num text-[11px] text-muted-foreground">
          {t("expires", { date: formatDate(preview.expiresAt, locale) })}
        </p>
      </div>

      {needsRegister ? (
        <>
          <p className="text-[13px] text-muted-foreground">{t("registerHint")}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="invite-first-name">{t("firstName")}</Label>
              <Input
                id="invite-first-name"
                autoComplete="given-name"
                value={firstName}
                disabled={pending}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="invite-last-name">{t("lastName")}</Label>
              <Input
                id="invite-last-name"
                autoComplete="family-name"
                value={lastName}
                disabled={pending}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="invite-password">{t("password")}</Label>
            <Input
              id="invite-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              disabled={pending}
              onChange={(e) => setPassword(e.target.value)}
            />
            <p className="text-[11px] text-muted-foreground">{t("passwordHint")}</p>
          </div>
        </>
      ) : (
        <p className="text-[13px] text-muted-foreground">{t("existingHint")}</p>
      )}

      {error ? (
        <p className="text-[13px] text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <Button
        type="submit"
        className="w-full"
        disabled={pending || (needsRegister && password.length < 8)}
      >
        {pending ? (
          <>
            <Spinner className="size-3.5" />
            {t("accepting")}
          </>
        ) : (
          t("accept")
        )}
      </Button>
    </form>
  );
}
