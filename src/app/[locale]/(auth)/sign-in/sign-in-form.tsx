"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link, useRouter } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/client";
import { appConfig } from "@/config/app.config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OAuthButtons } from "../oauth-buttons";

type Status = "idle" | "sending" | "sent" | "not-configured";

/**
 * Sign-in with the magic link as the featured method and, when
 * appConfig.auth.passwordEnabled, a password tab next to it.
 */
export function SignInForm() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  function getClient() {
    try {
      return createClient();
    } catch {
      setStatus("not-configured");
      return null;
    }
  }

  async function handleMagicLink(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");

    const supabase = getClient();
    if (!supabase) return;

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

  async function handlePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");

    const supabase = getClient();
    if (!supabase) return;

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setStatus("idle");
      toast.error(t("invalidCredentials"));
      return;
    }

    // Users with 2FA enrolled verify their authenticator code next; the
    // proxy enforces this anyway, but routing directly avoids a redirect.
    const { data: aal } =
      await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.currentLevel === "aal1" && aal?.nextLevel === "aal2") {
      router.push("/mfa");
      return;
    }

    router.push("/app");
    router.refresh();
  }

  const emailField = (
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
  );

  const magicLinkForm = (
    <form onSubmit={handleMagicLink} className="flex flex-col gap-4">
      {emailField}
      <Button type="submit" disabled={status === "sending"}>
        {status === "sending" ? t("sending") : t("submit")}
      </Button>
      {status === "sent" && (
        <p className="text-sm text-muted-foreground">{t("checkInbox")}</p>
      )}
    </form>
  );

  return (
    <div className="mt-8 flex flex-col gap-4">
      <OAuthButtons onNotConfigured={() => setStatus("not-configured")} />

      {appConfig.auth.passwordEnabled ? (
        <Tabs defaultValue="magic-link">
          <TabsList className="w-full">
            <TabsTrigger value="magic-link" className="flex-1">
              {t("magicLinkTab")}
            </TabsTrigger>
            <TabsTrigger value="password" className="flex-1">
              {t("passwordTab")}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="magic-link" className="pt-2">
            {magicLinkForm}
          </TabsContent>
          <TabsContent value="password" className="pt-2">
            <form onSubmit={handlePassword} className="flex flex-col gap-4">
              {emailField}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">{t("passwordLabel")}</Label>
                  <Link
                    href="/forgot-password"
                    className="text-xs text-muted-foreground underline-offset-4 hover:underline"
                  >
                    {t("forgotPasswordLink")}
                  </Link>
                </div>
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  dir="ltr"
                />
              </div>
              <Button type="submit" disabled={status === "sending"}>
                {status === "sending" ? t("sending") : t("passwordSubmit")}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      ) : (
        magicLinkForm
      )}

      {status === "not-configured" && (
        <p className="text-sm text-amber-600">{t("notConfigured")}</p>
      )}

      {appConfig.auth.passwordEnabled && (
        <p className="text-sm text-muted-foreground">
          {t("noAccount")}{" "}
          <Link
            href="/sign-up"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            {t("signUpLink")}
          </Link>
        </p>
      )}
    </div>
  );
}
