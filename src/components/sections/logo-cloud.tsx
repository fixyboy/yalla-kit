import { getTranslations } from "next-intl/server";
import { InfiniteSlider } from "@/components/ui/infinite-slider";
import {
  NextjsLogo,
  ReactLogo,
  SupabaseLogo,
  TailwindLogo,
  TypescriptLogo,
  VercelLogo,
} from "@/components/logos";

// Brand names are proper nouns, not translatable copy, so they live here
// next to their marks instead of in the message files.
const stack = [
  { name: "Next.js", Logo: NextjsLogo },
  { name: "React", Logo: ReactLogo },
  { name: "Supabase", Logo: SupabaseLogo },
  { name: "Tailwind CSS", Logo: TailwindLogo },
  { name: "TypeScript", Logo: TypescriptLogo },
  { name: "Vercel", Logo: VercelLogo },
] as const;

/**
 * Scrolling "built with" strip showing the kit's real stack (SVG marks in
 * src/components/logos/). Title lives in messages under `sections.logoCloud`.
 * When the project has real customers, swap the stack for their logos and
 * update the title; the slider takes any children.
 */
export async function LogoCloud() {
  const t = await getTranslations("sections.logoCloud");

  return (
    <section className="border-y border-foreground/10 py-10">
      <p className="text-center text-sm font-semibold uppercase tracking-widest text-foreground/50">
        {t("title")}
      </p>
      <div className="relative mx-auto mt-6 max-w-5xl [mask-image:linear-gradient(to_right,transparent,#000_15%,#000_85%,transparent)]">
        <InfiniteSlider gap={64} speed={40}>
          {stack.map(({ name, Logo }) => (
            <span
              key={name}
              className="flex items-center gap-2.5 whitespace-nowrap text-foreground/60"
            >
              <Logo className="size-6" />
              <span dir="ltr" className="text-lg font-semibold">
                {name}
              </span>
            </span>
          ))}
        </InfiniteSlider>
      </div>
    </section>
  );
}
