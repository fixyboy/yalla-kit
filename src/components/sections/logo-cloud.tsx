import { getTranslations } from "next-intl/server";
import { InfiniteSlider } from "@/components/ui/infinite-slider";

/**
 * Scrolling strip of customer/partner names. Copy lives in messages under
 * `sections.logoCloud` (title + brands array). Replace the text brands with
 * <Image> logos once the project has real ones; the slider takes any children.
 */
export async function LogoCloud() {
  const t = await getTranslations("sections.logoCloud");
  const brands = t.raw("brands") as string[];

  return (
    <section className="border-y border-foreground/10 py-10">
      <p className="text-center text-sm font-semibold uppercase tracking-widest text-foreground/50">
        {t("title")}
      </p>
      <div className="relative mx-auto mt-6 max-w-5xl [mask-image:linear-gradient(to_right,transparent,#000_15%,#000_85%,transparent)]">
        <InfiniteSlider gap={64} speed={40}>
          {brands.map((brand) => (
            <span
              key={brand}
              className="whitespace-nowrap text-lg font-semibold text-foreground/40"
            >
              {brand}
            </span>
          ))}
        </InfiniteSlider>
      </div>
    </section>
  );
}
