"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";

/**
 * Verifies the 6-digit authenticator code and continues to `next`
 * (validated: same-site relative paths only). Includes a sign-out escape
 * so a user without their phone is never stuck; recovery is an admin
 * resetting 2FA from the admin panel (see when-things-break.md).
 */
export function MfaForm() {
  const t = useTranslations("auth");
  const router = useRouter();
  const searchParams = useSearchParams();
  const [factorId, setFactorId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const rawNext = searchParams.get("next");
  // Same-site relative paths only (mirrors the auth callback's guard),
  // and next-intl re-adds the locale, so strip a leading locale segment.
  const next =
    rawNext && /^\/(?![/\\])/.test(rawNext)
      ? rawNext.replace(/^\/(ar|en)(?=\/|$)/, "") || "/app"
      : "/app";

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let supabase;
      try {
        supabase = createClient();
      } catch {
        router.replace("/sign-in");
        return;
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (cancelled) return;
      if (!user) {
        router.replace("/sign-in");
        return;
      }

      const { data: aal } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (cancelled) return;
      if (aal?.currentLevel === "aal2" || aal?.nextLevel !== "aal2") {
        // Already verified, or no factor to verify: nothing to do here.
        router.replace(next);
        return;
      }

      const { data: factors } = await supabase.auth.mfa.listFactors();
      if (cancelled) return;
      setFactorId(factors?.totp?.[0]?.id ?? null);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleVerify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!factorId || code.length !== 6) return;
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code,
      });
      if (error) {
        toast.error(t("mfaInvalidCode"));
        setCode("");
        return;
      }
      router.push(next);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // Nothing to sign out of.
    }
    router.push("/sign-in");
    router.refresh();
  }

  return (
    <form onSubmit={handleVerify} className="mt-8 flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label>{t("mfaCodeLabel")}</Label>
        <InputOTP maxLength={6} value={code} onChange={setCode} autoFocus>
          <InputOTPGroup>
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <InputOTPSlot key={index} index={index} />
            ))}
          </InputOTPGroup>
        </InputOTP>
      </div>

      <Button type="submit" disabled={busy || !factorId || code.length !== 6}>
        {busy ? t("sending") : t("mfaSubmit")}
      </Button>

      <div className="flex flex-col gap-1 text-sm text-muted-foreground">
        <p>{t("mfaLostDevice")}</p>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-fit underline underline-offset-4 hover:text-foreground"
        >
          {t("mfaSignOut")}
        </button>
      </div>
    </form>
  );
}
