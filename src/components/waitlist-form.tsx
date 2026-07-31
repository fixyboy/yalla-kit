"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function WaitlistForm({ expanded = false }: { expanded?: boolean }) {
  const t = useTranslations("waitlist");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [twitterAccount, setTwitterAccount] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);

    const res = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, name, twitterAccount }),
    }).catch(() => null);

    setSending(false);

    if (res?.ok) {
      toast.success(t("success"));
      setEmail("");
      setName("");
      setTwitterAccount("");
    } else if (res?.status === 503) {
      toast.error(t("notConfigured"));
    } else {
      toast.error(t("error"));
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={
        expanded
          ? "mt-8 flex w-full flex-col gap-4"
          : "mx-auto mt-6 flex w-full max-w-md gap-2"
      }
    >
      {expanded && (
        <div className="space-y-2">
          <Label htmlFor="waitlist-name">{t("nameLabel")}</Label>
          <Input
            id="waitlist-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t("namePlaceholder")}
            maxLength={100}
          />
        </div>
      )}
      <div className={expanded ? "space-y-2" : "contents"}>
        {expanded && <Label htmlFor="waitlist-email">{t("emailLabel")}</Label>}
        <Input
          id="waitlist-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t("emailPlaceholder")}
          dir="ltr"
        />
      </div>
      {expanded && (
        <div className="space-y-2">
          <Label htmlFor="waitlist-social">{t("socialLabel")}</Label>
          <Input
            id="waitlist-social"
            value={twitterAccount}
            onChange={(event) => setTwitterAccount(event.target.value)}
            placeholder={t("socialPlaceholder")}
            maxLength={100}
            dir="ltr"
          />
          <p className="text-xs text-muted-foreground">{t("socialHint")}</p>
        </div>
      )}
      <Button type="submit" disabled={sending}>
        {sending ? t("sending") : t("submit")}
      </Button>
    </form>
  );
}
