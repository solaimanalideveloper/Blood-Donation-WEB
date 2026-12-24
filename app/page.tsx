import { Hero } from "@/app/hero";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

import { SectionTitle } from "@/components/ui/section-title";
import { StatsGrid } from "@/components/ui/stats-grid";
import { BenefitsSection } from "@/components/ui/benefits-section";
import { CtaSection } from "@/components/ui/cta-section";
import { AnimateOnScroll } from "@/components/ui/animate-on-scroll";

export default function Home() {
  return (
    <main className="flex flex-col min-h-screen">
      <Navbar />

      <Hero />

      <section className="py-24 bg-white/90 backdrop-blur-md">
        <AnimateOnScroll>
          <SectionTitle title="How It Works" description="Simple, safe, life-saving" />
        </AnimateOnScroll>
      </section>

      <section className="py-16 md:py-20 bg-white">
        <AnimateOnScroll>
          <StatsGrid />
        </AnimateOnScroll>
      </section>

      <section className="py-16 md:py-20 crimson-50">
        <AnimateOnScroll>
          <BenefitsSection />
        </AnimateOnScroll>
      </section>

      <section className="py-16 md:py-20 bg-white">
        <AnimateOnScroll>
          <CtaSection />
        </AnimateOnScroll>
      </section>

      <Footer />
    </main>
  );
}