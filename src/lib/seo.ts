import type { Metadata } from "next";
import { appConfig } from "@/config/app.config";
import { getAppUrl } from "@/lib/env";

export function localizedPath(locale: string, path = "") {
  const normalizedPath = path === "/" ? "" : path;
  return `/${locale}${normalizedPath}`;
}

export function absoluteLocalizedUrl(locale: string, path = "") {
  return `${getAppUrl()}${localizedPath(locale, path)}`;
}

export function localizedAlternates(locale: string, path = "") {
  return {
    canonical: localizedPath(locale, path),
    languages: {
      ...Object.fromEntries(
        appConfig.i18n.locales.map((language) => [
          language,
          localizedPath(language, path),
        ]),
      ),
      "x-default": localizedPath(appConfig.i18n.defaultLocale, path),
    },
  };
}

export function pageMetadata({
  locale,
  path,
  title,
  description,
}: {
  locale: string;
  path: string;
  title: string;
  description: string;
}): Metadata {
  return {
    title,
    description,
    alternates: localizedAlternates(locale, path),
    openGraph: {
      type: "website",
      locale,
      url: localizedPath(locale, path),
      title,
      description,
    },
    twitter: { card: "summary", title, description },
  };
}
