"use client";

import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { appConfig, type Locale } from "@/config/app.config";
import { Button } from "@/components/ui/button";

export function LocaleSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const other =
    routing.locales.find((l) => l !== locale) ?? routing.defaultLocale;

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => router.replace(pathname, { locale: other })}
    >
      {appConfig.i18n.localeNames[other as Locale]}
    </Button>
  );
}
