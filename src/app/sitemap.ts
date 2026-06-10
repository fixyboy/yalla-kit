import type { MetadataRoute } from "next";
import { appConfig } from "@/config/app.config";
import { getAppUrl } from "@/lib/env";

/**
 * Localized sitemap with hreflang alternates. Add new PUBLIC routes here
 * when you create them; protected /app pages stay out (see robots.ts).
 */
const publicRoutes = ["", "/pricing", "/contact", "/privacy", "/terms"];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getAppUrl();

  return publicRoutes.map((route) => ({
    url: `${base}/${appConfig.i18n.defaultLocale}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : 0.7,
    alternates: {
      languages: Object.fromEntries(
        appConfig.i18n.locales.map((locale) => [
          locale,
          `${base}/${locale}${route}`,
        ])
      ),
    },
  }));
}
