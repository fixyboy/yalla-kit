import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { Button } from "@/components/ui/button";

export async function SiteHeader() {
  const t = await getTranslations("common");

  return (
    <header className="border-b">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link href="/" className="text-lg font-bold tracking-tight">
          {t("appName")}
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          <Button variant="ghost" asChild className="hidden sm:inline-flex">
            <Link href="/pricing">{t("pricing")}</Link>
          </Button>
          <Button variant="ghost" asChild className="hidden lg:inline-flex">
            <Link href="/about">{t("about")}</Link>
          </Button>
          <Button variant="ghost" asChild className="hidden sm:inline-flex">
            <Link href="/blog">{t("blog")}</Link>
          </Button>
          <Button variant="ghost" asChild className="hidden sm:inline-flex">
            <Link href="/contact">{t("contact")}</Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link href="/app">{t("dashboard")}</Link>
          </Button>
          <Button asChild>
            <Link href="/sign-in">{t("signIn")}</Link>
          </Button>
          <LocaleSwitcher />
        </nav>
      </div>
    </header>
  );
}
