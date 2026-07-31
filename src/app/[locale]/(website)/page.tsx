import { SiteHeader } from "@/components/site-header";
import {
  Hero,
  LogoCloud,
  FeaturesGrid,
  HowItWorks,
  WithWithout,
  Testimonials,
  PricingSection,
  Faq,
  Cta,
  Footer,
} from "@/components/sections";
import { getPlanPresentations } from "@/lib/plans/presentation-server";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const presentations = await getPlanPresentations(locale);

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <LogoCloud />
        <FeaturesGrid />
        <HowItWorks />
        <WithWithout />
        <Testimonials />
        <PricingSection presentations={presentations} />
        <Faq />
        <Cta />
      </main>
      <Footer />
    </div>
  );
}
