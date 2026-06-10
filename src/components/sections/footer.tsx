import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { appConfig } from "@/config/app.config";

/**
 * Site footer. Copy lives in messages under `sections.footer`
 * (tagline, rights) and reuses `common` for the nav links.
 */
export async function Footer() {
  const t = await getTranslations("sections.footer");
  const tCommon = await getTranslations("common");

  return (
    <footer className="border-t border-foreground/10">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-6 py-10 sm:flex-row sm:justify-between">
        <div className="text-center sm:text-start">
          <p className="font-semibold">{appConfig.name}</p>
          <p className="mt-1 text-sm text-foreground/50">{t("tagline")}</p>
        </div>
        <nav className="flex flex-wrap items-center justify-center gap-6 text-sm text-foreground/70">
          <Link href="/" className="hover:text-foreground">
            {tCommon("home")}
          </Link>
          <Link href="/pricing" className="hover:text-foreground">
            {tCommon("pricing")}
          </Link>
          <Link href="/contact" className="hover:text-foreground">
            {tCommon("contact")}
          </Link>
          <Link href="/privacy" className="hover:text-foreground">
            {tCommon("privacy")}
          </Link>
          <Link href="/terms" className="hover:text-foreground">
            {tCommon("terms")}
          </Link>
        </nav>
      </div>
      <div className="border-t border-foreground/10 py-6 text-center text-sm text-foreground/50">
        © {new Date().getFullYear()} {appConfig.name}. {t("rights")}
      </div>
    </footer>
  );
}
