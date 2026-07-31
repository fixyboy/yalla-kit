"use client";

import { useEffect } from "react";
import { Crisp } from "crisp-sdk-web";
import { createClient } from "@/lib/supabase/client";

const websiteId = process.env.NEXT_PUBLIC_CRISP_WEBSITE_ID;

/** Optional live chat. Unset env means no script, request, cookie, or UI. */
export function CrispChat() {
  useEffect(() => {
    if (!websiteId) return;
    Crisp.configure(websiteId);

    const supabase = createClient();
    void supabase.auth.getUser().then(({ data }) => {
      const user = data.user;
      if (!user?.email) return;
      Crisp.user.setEmail(user.email);
      const name = user.user_metadata?.full_name;
      if (typeof name === "string" && name.trim()) {
        Crisp.user.setNickname(name.trim());
      }
    });
  }, []);

  return null;
}
