"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";

type Phase =
  | { name: "loading" }
  | { name: "off" }
  | { name: "enrolling"; factorId: string; qrCode: string; secret: string }
  | { name: "on"; factorId: string }
  | { name: "disabling"; factorId: string };

/**
 * Optional two-factor authentication (authenticator app / TOTP), per user.
 * Enroll: QR + manual secret, then a 6-digit code activates the factor.
 * Disable: asks for a current code (elevates the session to AAL2, which
 * Supabase requires before unenrolling). Enforcement at sign-in lives in
 * src/lib/supabase/proxy-session.ts; admin recovery in the admin panel.
 */
export function TwoFactorSection() {
  const t = useTranslations("settings");
  const [phase, setPhase] = useState<Phase>({ name: "loading" });
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase.auth.mfa.listFactors();
        if (cancelled) return;
        const verified = data?.totp?.[0];
        setPhase(verified ? { name: "on", factorId: verified.id } : { name: "off" });
      } catch {
        if (!cancelled) setPhase({ name: "off" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function startEnroll() {
    setBusy(true);
    setCode("");
    try {
      const supabase = createClient();
      // Clean up abandoned unverified factors first; Supabase refuses new
      // enrollments once too many pile up.
      const { data: existing } = await supabase.auth.mfa.listFactors();
      for (const factor of existing?.all ?? []) {
        if (factor.status === "unverified") {
          await supabase.auth.mfa.unenroll({ factorId: factor.id });
        }
      }

      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
      });
      if (error || !data || data.type !== "totp") {
        toast.error(t("saveError"));
        return;
      }
      setPhase({
        name: "enrolling",
        factorId: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
      });
    } finally {
      setBusy(false);
    }
  }

  async function confirmEnroll() {
    if (phase.name !== "enrolling" || code.length !== 6) return;
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: phase.factorId,
        code,
      });
      if (error) {
        toast.error(t("mfaInvalidCode"));
        setCode("");
        return;
      }
      toast.success(t("mfaEnabledToast"));
      setPhase({ name: "on", factorId: phase.factorId });
      setCode("");
    } finally {
      setBusy(false);
    }
  }

  async function confirmDisable() {
    if (phase.name !== "disabling" || code.length !== 6) return;
    setBusy(true);
    try {
      const supabase = createClient();
      // Unenrolling a verified factor requires an AAL2 session; verifying
      // a fresh code gets us there.
      const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify(
        { factorId: phase.factorId, code },
      );
      if (verifyError) {
        toast.error(t("mfaInvalidCode"));
        setCode("");
        return;
      }
      const { error } = await supabase.auth.mfa.unenroll({
        factorId: phase.factorId,
      });
      if (error) {
        toast.error(t("saveError"));
        return;
      }
      toast.success(t("mfaDisabledToast"));
      setPhase({ name: "off" });
      setCode("");
    } finally {
      setBusy(false);
    }
  }

  const codeInput = (
    <InputOTP maxLength={6} value={code} onChange={setCode}>
      <InputOTPGroup>
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <InputOTPSlot key={index} index={index} />
        ))}
      </InputOTPGroup>
    </InputOTP>
  );

  if (phase.name === "loading") {
    return <p className="text-sm text-muted-foreground">{t("mfaTitle")}…</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium">
            {t("mfaTitle")}
            <Badge
              variant={phase.name === "off" ? "outline" : "secondary"}
              className="ms-2"
            >
              {phase.name === "off" ? t("mfaOff") : t("mfaOn")}
            </Badge>
          </p>
          <p className="text-xs text-muted-foreground">{t("mfaHint")}</p>
        </div>
        {phase.name === "off" && (
          <Button variant="outline" size="sm" onClick={startEnroll} disabled={busy}>
            {t("mfaEnable")}
          </Button>
        )}
        {phase.name === "on" && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setCode("");
              setPhase({ name: "disabling", factorId: phase.factorId });
            }}
          >
            {t("mfaDisable")}
          </Button>
        )}
      </div>

      {phase.name === "enrolling" && (
        <div className="flex flex-col gap-4 rounded-lg border p-4">
          <p className="text-sm">{t("mfaScanQr")}</p>
          {/* qr_code is an SVG data URL straight from Supabase. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={phase.qrCode}
            alt={t("mfaScanQr")}
            width={176}
            height={176}
            className="rounded-md bg-white p-2"
          />
          <div className="flex flex-col gap-1">
            <Label>{t("mfaSecretLabel")}</Label>
            <code dir="ltr" className="w-fit rounded bg-muted px-2 py-1 text-xs">
              {phase.secret}
            </code>
          </div>
          <div className="flex flex-col gap-2">
            <Label>{t("mfaCodeLabel")}</Label>
            {codeInput}
          </div>
          <div className="flex gap-2">
            <Button onClick={confirmEnroll} disabled={busy || code.length !== 6}>
              {t("mfaVerify")}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setCode("");
                setPhase({ name: "off" });
              }}
            >
              {t("mfaCancel")}
            </Button>
          </div>
        </div>
      )}

      {phase.name === "disabling" && (
        <div className="flex flex-col gap-3 rounded-lg border p-4">
          <p className="text-sm">{t("mfaDisablePrompt")}</p>
          {codeInput}
          <div className="flex gap-2">
            <Button
              variant="destructive"
              onClick={confirmDisable}
              disabled={busy || code.length !== 6}
            >
              {t("mfaDisable")}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setCode("");
                setPhase({ name: "on", factorId: phase.factorId });
              }}
            >
              {t("mfaCancel")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
