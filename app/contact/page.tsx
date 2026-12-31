import type { Metadata } from "next";
import { ContactUs } from "@/components/contact/contact-us";

export const metadata: Metadata = {
  title: "Contact Us | Blood Donation Application",
  description: "Get in touch with the Blood Donation Application team.",
};

export default function ContactPage() {
  return (
    <main className="min-h-screen">
      <section className="bg-crimson-700 px-4 py-14 text-white sm:px-6 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-bold uppercase tracking-wider text-rose-100">Blood Donation Application support</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">Contact Us</h1>
          <p className="mt-4 max-w-2xl leading-7 text-white/85">
            Questions, feedback, or need help? We’d love to hear from you.
          </p>
        </div>
      </section>
      <ContactUs />
    </main>
  );
}
