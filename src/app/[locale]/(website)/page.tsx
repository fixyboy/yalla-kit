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

export default function HomePage() {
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
        <PricingSection />
        <Faq />
        <Cta />
      </main>
      <Footer />
    </div>
  );
}
