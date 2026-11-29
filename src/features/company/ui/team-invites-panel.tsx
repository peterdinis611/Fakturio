"use client";

import { useState, useTransition } from "react";
import { Mail, Trash2 } from "@/shared/icons";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "@/shared/toast";
import {
  createCompanyInviteAction,
  revokeCompanyInviteAction,
} from "@/features/company/api/invites";
import type { CompanyInvite } from "@/shared/api/types";
import { actionErrorMessage } from "@/shared/lib/action-utils";
import { formatDate } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import type { AppLocale } from "@/i18n/routing";
import { useRouter } from "@/i18n/navigation";

type Props = {
  initial: CompanyInvite[];
  canManage: boolean;
};

export function TeamInvitesPanel({ initial, canManage }: Props) {
  const t = useTranslations("Team");
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [invites, setInvites] = useState(initial);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"Admin" | "Member">("Member");

  if (!canManage) return null;

  function sendInvite(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const result = await createCompanyInviteAction({ email, role });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("inviteFailed"));
        return;
      }
      setInvites((prev) => [result.data!, ...prev]);
      setEmail("");
      toast.success(t("inviteSent"));
      router.refresh();
    });
  }

  function revoke(id: string) {
    startTransition(async () => {
      const result = await revokeCompanyInviteAction({ id });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("revokeFailed"));
        return;
      }
      setInvites((prev) => prev.filter((i) => i.id !== id));
      toast.success(t("revoked"));
      router.refresh();
    });
  }

  const pendingInvites = invites.filter((i) => !i.acceptedAt);

  return (
    <div className="space-y-4 rounded-[6px] border border-border bg-surface px-4 py-4">
      <div>
        <h2 className="text-[15px] font-medium text-ink">{t("title")}</h2>
        <p className="mt-1 text-[12px] text-muted-foreground">{t("description")}</p>
      </div>

      <form
        onSubmit={sendInvite}
        className="flex flex-col gap-3 sm:flex-row sm:items-end"
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <Label htmlFor="invite-email">{t("email")}</Label>
          <Input
            id="invite-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            disabled={pending}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="kolega@firma.sk"
          />
        </div>
        <div className="w-full space-y-1.5 sm:w-36">
          <Label htmlFor="invite-role">{t("role")}</Label>
          <Select
            value={role}
            disabled={pending}
            onValueChange={(v) => setRole(v as "Admin" | "Member")}
          >
            <SelectTrigger id="invite-role" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Member">{t("roleMember")}</SelectItem>
              <SelectItem value="Admin">{t("roleAdmin")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" disabled={pending || !email.trim()}>
          <Mail className="size-3.5" aria-hidden />
          {pending ? t("sending") : t("send")}
        </Button>
      </form>

      <div className="border-t border-rule pt-4">
        <p className="text-[12px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
          {t("pending")}
        </p>
        {pendingInvites.length === 0 ? (
          <p className="mt-2 text-[13px] text-muted-foreground">{t("empty")}</p>
        ) : (
          <ul className="mt-2 divide-y divide-rule">
            {pendingInvites.map((invite) => (
              <li
                key={invite.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-[13px] text-ink">{invite.email}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {invite.role === "Admin" ? t("roleAdmin") : t("roleMember")}
                    {" · "}
                    {t("expires", {
                      date: formatDate(invite.expiresAt, locale),
                    })}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={pending}
                  className="text-destructive hover:bg-destructive/5 hover:text-destructive"
                  onClick={() => revoke(invite.id)}
                >
                  <Trash2 className="size-3.5" aria-hidden />
                  {t("revoke")}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
