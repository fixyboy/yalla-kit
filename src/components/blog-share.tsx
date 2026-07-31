"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function BlogShare({
  url,
  title,
  shareLabel,
  copyLabel,
  copiedLabel,
}: {
  url: string;
  title: string;
  shareLabel: string;
  copyLabel: string;
  copiedLabel: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  async function share() {
    if (navigator.share) {
      await navigator.share({ title, url }).catch(() => undefined);
      return;
    }
    await copyLink();
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" size="sm" variant="outline" onClick={share}>
        <Share2 />
        {shareLabel}
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={copyLink}>
        {copied ? <Check /> : <Copy />}
        {copied ? copiedLabel : copyLabel}
      </Button>
    </div>
  );
}
