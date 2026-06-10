import type { MetadataRoute } from "next";
import { appConfig } from "@/config/app.config";
import { getAppUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const base = getAppUrl();

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/auth/",
        ...appConfig.i18n.locales.map((locale) => `/${locale}/app`),
      ],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
