import type { Metadata } from "next";
import { Readex_Pro, Noto_Kufi_Arabic } from "next/font/google";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { appConfig, isRtl } from "@/config/app.config";
import { getAppUrl } from "@/lib/env";
import { Providers } from "@/components/providers";
import { WhatsappFloat } from "@/components/whatsapp-float";
import { Analytics } from "@/components/analytics";
import { StructuredData } from "@/components/structured-data";
import "../globals.css";

// Readex Pro for Latin and Noto Kufi Arabic for Arabic: both are variable
// fonts with matching x-heights, so mixed bilingual lines stay level. Swap
// them here (and nowhere else) to rebrand the type stack.
const latin = Readex_Pro({
  subsets: ["latin"],
  variable: "--font-latin",
});

const arabic = Noto_Kufi_Arabic({
  subsets: ["arabic"],
  variable: "--font-arabic",
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });

  return {
    metadataBase: new URL(getAppUrl()),
    title: {
      default: t("title"),
      template: `%s | ${appConfig.name}`,
    },
    description: t("description"),
    alternates: {
      canonical: `/${locale}`,
      languages: {
        ...Object.fromEntries(
          appConfig.i18n.locales.map((l) => [l, `/${l}`])
        ),
        "x-default": `/${appConfig.i18n.defaultLocale}`,
      },
    },
    openGraph: {
      type: "website",
      siteName: appConfig.name,
      locale,
      url: `/${locale}`,
      title: t("title"),
      description: t("description"),
    },
    twitter: {
      card: "summary",
      title: t("title"),
      description: t("description"),
    },
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const [messages, metaT] = await Promise.all([
    getMessages(),
    getTranslations("meta"),
  ]);
  const dir = isRtl(locale) ? "rtl" : "ltr";
  // Brand theme class (see the "Brand themes" section in globals.css).
  const themeClass =
    appConfig.theme === "neutral" ? "" : ` theme-${appConfig.theme}`;

  return (
    <html
      lang={locale}
      dir={dir}
      className={`${latin.variable} ${arabic.variable} antialiased${themeClass}`}
      // next-themes mutates <html> on the client before hydration.
      suppressHydrationWarning
    >
      <body className="min-h-dvh bg-background text-foreground">
        <StructuredData
          data={[
            {
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: appConfig.name,
              url: getAppUrl(),
              description: metaT("description"),
              inLanguage: locale,
            },
            {
              "@context": "https://schema.org",
              "@type": "Organization",
              name: appConfig.name,
              url: getAppUrl(),
            },
          ]}
        />
        <NextIntlClientProvider locale={locale} messages={messages}>
          <Providers dir={dir}>
            {children}
            <WhatsappFloat />
          </Providers>
          <Analytics />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
