"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { appConfig } from "@/config/app.config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

type Status = "idle" | "sending" | "sent" | "not-configured";

export function SignInForm() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  async function handleGoogle() {
    let supabase;
    try {
      supabase = createClient();
    } catch {
      setStatus("not-configured");
      return;
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/${locale}/app`,
      },
    });

    if (error) toast.error(t("error"));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");

    let supabase;
    try {
      supabase = createClient();
    } catch {
      setStatus("not-configured");
      return;
    }

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/${locale}/app`,
      },
    });

    if (error) {
      setStatus("idle");
      toast.error(t("error"));
      return;
    }

    setStatus("sent");
    toast.success(t("checkInbox"));
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
      {appConfig.auth.googleEnabled && (
        <>
          <Button type="button" variant="outline" onClick={handleGoogle}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              className="size-4"
              aria-hidden
            >
              <path
                fill="#4285F4"
                d="M23.766 12.276c0-.815-.066-1.635-.207-2.438H12.24v4.62h6.482a5.554 5.554 0 0 1-2.399 3.647v3.017h3.868c2.27-2.09 3.575-5.177 3.575-8.846Z"
              />
              <path
                fill="#34A853"
                d="M12.24 24c3.236 0 5.966-1.062 7.955-2.878l-3.868-3.017c-1.077.733-2.467 1.148-4.083 1.148-3.13 0-5.785-2.112-6.738-4.951h-3.99v3.108A12.005 12.005 0 0 0 12.24 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.502 14.302a7.188 7.188 0 0 1 0-4.594V6.6H1.516a12.01 12.01 0 0 0 0 10.81l3.986-3.108Z"
              />
              <path
                fill="#EA4335"
                d="M12.24 4.748c1.765-.028 3.47.636 4.748 1.852l3.425-3.425C18.244 1.14 15.305-.034 12.24 0 7.665 0 3.483 2.578 1.516 6.6l3.986 3.108c.948-2.844 3.607-4.96 6.738-4.96Z"
              />
            </svg>
            {t("googleButton")}
          </Button>
          <div className="flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-xs text-muted-foreground">{t("or")}</span>
            <Separator className="flex-1" />
          </div>
        </>
      )}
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

      <Button type="submit" disabled={status === "sending"}>
        {status === "sending" ? t("sending") : t("submit")}
      </Button>

      {status === "sent" && (
        <p className="text-sm text-muted-foreground">{t("checkInbox")}</p>
      )}
      {status === "not-configured" && (
        <p className="text-sm text-amber-600">{t("notConfigured")}</p>
      )}
    </form>
  );
}
