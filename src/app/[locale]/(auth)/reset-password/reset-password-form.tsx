"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Status = "idle" | "saving" | "not-configured" | "no-session";

const MIN_PASSWORD_LENGTH = 8;

export function ResetPasswordForm() {
  const t = useTranslations("auth");
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (password.length < MIN_PASSWORD_LENGTH) {
      toast.error(t("passwordTooShort", { min: MIN_PASSWORD_LENGTH }));
      return;
    }
    if (password !== confirm) {
      toast.error(t("passwordMismatch"));
      return;
    }

    setStatus("saving");

    let supabase;
    try {
      supabase = createClient();
    } catch {
      setStatus("not-configured");
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      // The recovery link expired or was already used.
      setStatus("no-session");
      return;
    }

    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setStatus("idle");
      toast.error(t("error"));
      return;
    }

    toast.success(t("passwordUpdated"));
    router.push("/app");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="new-password">{t("newPasswordLabel")}</Label>
        <Input
          id="new-password"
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
      <div className="flex flex-col gap-2">
        <Label htmlFor="confirm-password">{t("confirmPasswordLabel")}</Label>
        <Input
          id="confirm-password"
          type="password"
          required
          minLength={MIN_PASSWORD_LENGTH}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
          dir="ltr"
        />
      </div>

      <Button type="submit" disabled={status === "saving"}>
        {status === "saving" ? t("sending") : t("resetSubmit")}
      </Button>

      {status === "no-session" && (
        <p className="text-sm text-amber-600">{t("resetLinkExpired")}</p>
      )}
      {status === "not-configured" && (
        <p className="text-sm text-amber-600">{t("notConfigured")}</p>
      )}
    </form>
  );
}
