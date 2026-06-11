import type { Metadata } from "next";
import { Geist, IBM_Plex_Sans_Arabic } from "next/font/google";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { appConfig, isRtl } from "@/config/app.config";
import { getAppUrl } from "@/lib/env";
import { Providers } from "@/components/providers";
import { WhatsappFloat } from "@/components/whatsapp-float";
import { Analytics } from "@/components/analytics";
import "../globals.css";

const latin = Geist({
  subsets: ["latin"],
  variable: "--font-latin",
});

const arabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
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

  const messages = await getMessages();
  const dir = isRtl(locale) ? "rtl" : "ltr";

  return (
    <html
      lang={locale}
      dir={dir}
      className={`${latin.variable} ${arabic.variable} antialiased`}
    >
      <body className="min-h-dvh bg-background text-foreground">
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
