"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { TriangleAlert } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

/**
 * Always-visible bar while an admin is impersonating a user. Rendered by
 * the (app) layout when the impersonation marker cookie is present.
 */
export function ImpersonationBanner({ targetEmail }: { targetEmail: string }) {
  const t = useTranslations("app.impersonation");
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function stop() {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/stop-impersonation", {
        method: "POST",
      });
      const data = await res.json().catch(() => null);
      router.push(data?.redirectTo ?? "/sign-in");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-500/15 px-4 py-2 text-sm text-amber-900 dark:text-amber-200">
      <p className="flex items-center gap-2">
        <TriangleAlert className="size-4 shrink-0" aria-hidden />
        {t("banner", { email: targetEmail })}
      </p>
      <Button size="sm" variant="outline" onClick={stop} disabled={busy}>
        {t("stop")}
      </Button>
    </div>
  );
}
