"use client";

import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { appConfig } from "@/config/app.config";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

/**
 * Social sign-in buttons, each gated by its appConfig.auth flag.
 * Renders nothing (not even the divider) when no provider is enabled.
 */
export function OAuthButtons({
  onNotConfigured,
}: {
  onNotConfigured: () => void;
}) {
  const t = useTranslations("auth");
  const locale = useLocale();

  const providers = [
    appConfig.auth.googleEnabled && ("google" as const),
    appConfig.auth.githubEnabled && ("github" as const),
  ].filter(Boolean) as ("google" | "github")[];

  if (providers.length === 0) return null;

  async function handleOAuth(provider: "google" | "github") {
    let supabase;
    try {
      supabase = createClient();
    } catch {
      onNotConfigured();
      return;
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/${locale}/app`,
      },
    });

    if (error) toast.error(t("error"));
  }

  return (
    <>
      {providers.includes("google") && (
        <Button type="button" variant="outline" onClick={() => handleOAuth("google")}>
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
      )}
      {providers.includes("github") && (
        <Button type="button" variant="outline" onClick={() => handleOAuth("github")}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            className="size-4 fill-current"
            aria-hidden
          >
            <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
          </svg>
          {t("githubButton")}
        </Button>
      )}
      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-xs text-muted-foreground">{t("or")}</span>
        <Separator className="flex-1" />
      </div>
    </>
  );
}
