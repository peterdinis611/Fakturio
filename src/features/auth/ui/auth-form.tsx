"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Eye, EyeOff } from "@/shared/icons";
import { useMemo, useState } from "react";
import { toast } from "@/shared/toast";
import { loginAction, registerAction } from "@/features/auth/api/auth";
import { checkPasswordAction } from "@/features/integrations/api/integrations";
import { actionErrorMessage } from "@/shared/lib/action-utils";
import { useBusyTransition } from "@/shared/lib/use-busy-transition";
import {
  evaluatePasswordRules,
  type PasswordRuleId,
} from "@/shared/lib/password";
import { Link } from "@/i18n/navigation";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Spinner } from "@/shared/ui/spinner";
import { TurnstileWidget } from "@/features/auth/ui/turnstile-widget";
import "./auth-form.css";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
const DEMO_LOGIN_ENABLED =
  process.env.NODE_ENV === "development"
  || process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === "true";

/** Breach count above which the warning is phrased more strongly (still non-blocking). */
const PWNED_HUGE_THRESHOLD = 100_000;

type AuthFormProps = {
  mode: "sign-in" | "sign-up";
};

const RULE_LABEL: Record<PasswordRuleId, "passwordRuleMin" | "passwordRuleUpper" | "passwordRuleLower" | "passwordRuleSpecial"> = {
  minLength: "passwordRuleMin",
  upper: "passwordRuleUpper",
  lower: "passwordRuleLower",
  special: "passwordRuleSpecial",
};

export function AuthForm({ mode }: AuthFormProps) {
  const t = useTranslations("Auth");
  const tr = useTranslations("Registry");
  const router = useRouter();
  const { pending, run } = useBusyTransition();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  const passwordRules = useMemo(
    () => evaluatePasswordRules(password),
    [password],
  );

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      const message = t("turnstileRequired");
      setError(message);
      toast.error(message);
      return;
    }

    if (mode === "sign-up" && !privacyAccepted) {
      const message = t("privacyRequired");
      setError(message);
      toast.error(message);
      return;
    }

    run(async () => {
      if (mode === "sign-up") {
        // Soft warning only (HIBP k-anonymity via backend); never blocks sign-up.
        const check = await checkPasswordAction({ password }).catch(() => null);
        const pwned = check?.data;
        if (pwned?.pwned && pwned.count > 0) {
          const count = pwned.count.toLocaleString();
          toast.warning(
            pwned.count >= PWNED_HUGE_THRESHOLD
              ? tr("passwordPwnedHuge", { count })
              : tr("passwordPwned", { count }),
          );
        }
      }

      const result =
        mode === "sign-in"
          ? await loginAction({
              email,
              password,
              turnstileToken: turnstileToken ?? undefined,
            })
          : await registerAction({
              email,
              password,
              firstName,
              lastName,
              turnstileToken: turnstileToken ?? undefined,
            });

      if (!result?.data) {
        const message =
          actionErrorMessage(result ?? {}) ?? t("authFailed");
        setError(message);
        toast.error(message);
        return;
      }

      toast.success(mode === "sign-in" ? t("signedIn") : t("registered"));
      router.replace("/dashboard");
      router.refresh();
    });
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      {mode === "sign-up" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="firstName">{t("firstName")}</Label>
            <Input
              id="firstName"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              autoComplete="given-name"
              disabled={pending}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lastName">{t("lastName")}</Label>
            <Input
              id="lastName"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              autoComplete="family-name"
              disabled={pending}
            />
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">{t("email")}</Label>
        <Input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
          disabled={pending}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">{t("password")}</Label>
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={
              mode === "sign-in" ? "current-password" : "new-password"
            }
            required
            minLength={mode === "sign-up" ? 8 : 1}
            disabled={pending}
            className="pr-10"
            aria-describedby={mode === "sign-up" ? "password-rules" : undefined}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            disabled={pending}
            aria-label={showPassword ? t("hidePassword") : t("showPassword")}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center text-muted-foreground transition-colors hover:text-ink disabled:opacity-50"
          >
            {showPassword ? (
              <EyeOff className="size-4" aria-hidden />
            ) : (
              <Eye className="size-4" aria-hidden />
            )}
          </button>
        </div>
        {mode === "sign-up" ? (
          <ul id="password-rules" className="password-rules" aria-live="polite">
            {passwordRules.map((rule) => (
              <li key={rule.id} data-ok={rule.ok ? "true" : "false"}>
                <span className="password-rules-mark" aria-hidden>
                  {rule.ok ? "✓" : "·"}
                </span>
                {t(RULE_LABEL[rule.id])}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {mode === "sign-up" ? (
        <div className="flex items-start gap-2.5 rounded-[4px] border border-border bg-raised/30 px-3 py-2.5">
          <Checkbox
            id="privacyAccepted"
            checked={privacyAccepted}
            onCheckedChange={(checked) =>
              setPrivacyAccepted(checked === true)
            }
            disabled={pending}
            aria-invalid={Boolean(error && !privacyAccepted)}
            className="mt-0.5"
          />
          <Label
            htmlFor="privacyAccepted"
            className="text-[12.5px] leading-snug font-normal text-muted-foreground"
          >
            {t.rich("privacyConsent", {
              privacy: (chunks) => (
                <Link
                  href="/privacy"
                  className="font-medium text-ink underline underline-offset-2"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {chunks}
                </Link>
              ),
              terms: (chunks) => (
                <Link
                  href="/terms"
                  className="font-medium text-ink underline underline-offset-2"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {chunks}
                </Link>
              ),
            })}
          </Label>
        </div>
      ) : null}

      {TURNSTILE_SITE_KEY ? (
        <TurnstileWidget siteKey={TURNSTILE_SITE_KEY} onToken={setTurnstileToken} />
      ) : null}

      {error ? <p className="text-xs text-destructive">{error}</p> : null}

      <Button
        type="submit"
        disabled={
          pending
          || (mode === "sign-up" && !privacyAccepted)
          || (!!TURNSTILE_SITE_KEY && !turnstileToken)
        }
        className="w-full"
      >
        {pending ? (
          <span className="inline-flex items-center gap-2">
            <Spinner size="sm" label={t("submitting")} />
            {t("submitting")}
          </span>
        ) : mode === "sign-in" ? (
          t("signInSubmit")
        ) : (
          t("signUpSubmit")
        )}
      </Button>

      {mode === "sign-in" && DEMO_LOGIN_ENABLED ? (
        <div className="space-y-2">
          <div className="relative flex items-center gap-3 py-0.5">
            <span className="h-px flex-1 bg-border" aria-hidden />
            <span className="text-[11px] tracking-wide text-faint uppercase">
              {t("demoDivider")}
            </span>
            <span className="h-px flex-1 bg-border" aria-hidden />
          </div>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={pending}
            onClick={() => {
              setError(null);
              setEmail("demo@fakturio.sk");
              setPassword("Demo123!");
              run(async () => {
                const result = await loginAction({
                  email: "demo@fakturio.sk",
                  password: "Demo123!",
                });
                if (!result?.data) {
                  const message =
                    actionErrorMessage(result ?? {}) ?? t("authFailed");
                  setError(message);
                  toast.error(message);
                  return;
                }
                toast.success(t("demoSignedIn"));
                router.replace("/dashboard");
                router.refresh();
              });
            }}
          >
            {pending ? (
              <Spinner size="sm" label={t("submitting")} />
            ) : null}
            {t("demoLogin")}
          </Button>
          <p className="text-center text-[11px] text-muted-foreground">
            {t("demoHint")}
          </p>
        </div>
      ) : null}
    </form>
  );
}
