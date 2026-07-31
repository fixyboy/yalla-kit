"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Status = "idle" | "sending" | "sent" | "not-configured";

export function ForgotPasswordForm() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");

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

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/${locale}/reset-password`,
    });

    if (error) {
      setStatus("idle");
      toast.error(t("error"));
      return;
    }

    // Always report success so the form does not leak which emails exist.
    setStatus("sent");
    toast.success(t("resetLinkSent"));
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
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
        {status === "sending" ? t("sending") : t("forgotSubmit")}
      </Button>

      {status === "sent" && (
        <p className="text-sm text-muted-foreground">{t("resetLinkSent")}</p>
      )}
      {status === "not-configured" && (
        <p className="text-sm text-amber-600">{t("notConfigured")}</p>
      )}
    </form>
  );
}
