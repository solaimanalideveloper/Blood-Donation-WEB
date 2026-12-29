import { Hero } from "@/app/hero";

import { CtaSection } from "@/components/ui/cta-section";
import { AnimateOnScroll } from "@/components/ui/animate-on-scroll";
import { PendingRequestsPreview } from "@/app/pending-requests-preview";
import { MapPin, Search, UserPlus } from "lucide-react";
import { ContactUs } from "@/components/contact/contact-us";

const HOW_IT_WORKS = [
  {
    title: "Register",
    description: "Create an account and choose the role that matches your need.",
    icon: UserPlus,
  },
  {
    title: "Find or create",
    description: "Search by blood group and location or submit a blood request.",
    icon: Search,
  },
  {
    title: "Coordinate",
    description: "Use verified request details and dashboard workflows to respond.",
    icon: MapPin,
  },
];

export default function Home() {
  return (
    <main className="flex flex-col min-h-screen">
      <Hero />

      <section id="how-it-works" className="scroll-mt-24 bg-white px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <AnimateOnScroll>
            <div className="mb-10 max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-wider text-crimson-700">How it works</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                From need to coordinated response
              </h2>
            </div>
          </AnimateOnScroll>
          <div className="grid gap-5 md:grid-cols-3">
            {HOW_IT_WORKS.map((step, index) => (
              <AnimateOnScroll key={step.title} animation="pop">
                <article className="h-full rounded-xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex size-11 items-center justify-center rounded-lg bg-crimson-50 text-crimson-700">
                      <step.icon className="size-5" aria-hidden="true" />
                    </div>
                    <span className="text-sm font-bold text-slate-400">0{index + 1}</span>
                  </div>
                  <h3 className="mt-5 text-xl font-bold text-slate-900">{step.title}</h3>
                  <p className="mt-2 leading-7 text-slate-600">{step.description}</p>
                </article>
              </AnimateOnScroll>
            ))}
          </div>
        </div>
      </section>

      <PendingRequestsPreview />

      <section className="px-4 py-16 sm:px-6 lg:px-8 lg:py-20 bg-slate-50">
        <AnimateOnScroll>
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-6 lg:grid-cols-3">
              {[
                ["Blood group search", "Narrow donor availability by blood group and location."],
                ["Public request visibility", "View pending requests with only public-safe details."],
                ["Role-based workflows", "Keep administration, volunteer, donor, and recipient actions properly scoped."],
              ].map(([title, description]) => (
                <article key={title} className="rounded-xl border border-slate-200 bg-white p-6">
                  <h3 className="text-lg font-bold text-slate-900">{title}</h3>
                  <p className="mt-2 leading-7 text-slate-600">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </AnimateOnScroll>
      </section>

      <section className="py-16 md:py-20 bg-white">
        <AnimateOnScroll>
          <CtaSection />
        </AnimateOnScroll>
      </section>

      <ContactUs />
    </main>
  );
}