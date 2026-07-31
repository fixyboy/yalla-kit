"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OAuthButtons } from "../oauth-buttons";

type Status = "idle" | "sending" | "sent" | "not-configured";

const MIN_PASSWORD_LENGTH = 8;

export function SignUpForm() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (password.length < MIN_PASSWORD_LENGTH) {
      toast.error(t("passwordTooShort", { min: MIN_PASSWORD_LENGTH }));
      return;
    }

    setStatus("sending");

    let supabase;
    try {
      supabase = createClient();
    } catch {
      setStatus("not-configured");
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/${locale}/app`,
      },
    });

    if (error) {
      setStatus("idle");
      toast.error(t("error"));
      return;
    }

    // Supabase returns a user with no identities when the email is already
    // registered (it does not error, to avoid leaking who has an account).
    if (data.user && data.user.identities?.length === 0) {
      setStatus("idle");
      toast.error(t("emailInUse"));
      return;
    }

    setStatus("sent");
    toast.success(t("confirmInbox"));
  }

  return (
    <div className="mt-8 flex flex-col gap-4">
      <OAuthButtons onNotConfigured={() => setStatus("not-configured")} />

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">{t("emailLabel")}</Label>
          <Input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("emailPlaceholder")}
            dir="ltr"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">{t("passwordLabel")}</Label>
          <Input
            id="password"
            type="password"
            required
            minLength={MIN_PASSWORD_LENGTH}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            dir="ltr"
          />
          <p className="text-xs text-muted-foreground">
            {t("passwordHint", { min: MIN_PASSWORD_LENGTH })}
          </p>
        </div>

        <Button type="submit" disabled={status === "sending"}>
          {status === "sending" ? t("sending") : t("signUpSubmit")}
        </Button>

        {status === "sent" && (
          <p className="text-sm text-muted-foreground">{t("confirmInbox")}</p>
        )}
        {status === "not-configured" && (
          <p className="text-sm text-amber-600">{t("notConfigured")}</p>
        )}
      </form>

      <p className="text-sm text-muted-foreground">
        {t("haveAccount")}{" "}
        <Link
          href="/sign-in"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          {t("signInLink")}
        </Link>
      </p>
    </div>
  );
}
