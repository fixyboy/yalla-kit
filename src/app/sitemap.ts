import type { MetadataRoute } from "next";
import { appConfig } from "@/config/app.config";
import { getAppUrl } from "@/lib/env";
import { getPostSlugs } from "@/lib/blog";
import { getDocSlugs } from "@/lib/docs";

/**
 * Localized sitemap with hreflang alternates. Add new PUBLIC routes here
 * when you create them; protected /app pages stay out (see robots.ts).
 * Blog posts and docs are discovered from src/content/{blog,docs}
 * automatically (slugs are identical across locales, test-enforced).
 */
const publicRoutes = [
  "",
  "/pricing",
  "/blog",
  "/docs",
  "/contact",
  "/about",
  "/waitlist",
  "/privacy",
  "/terms",
  "/refund",
  "/cookies",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getAppUrl();

  const routes = [
    ...publicRoutes,
    ...getPostSlugs(appConfig.i18n.defaultLocale).map(
      (slug) => `/blog/${slug}`,
    ),
    ...getDocSlugs(appConfig.i18n.defaultLocale).map(
      (slug) => `/docs/${slug}`,
    ),
  ];

  return routes.map((route) => ({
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
