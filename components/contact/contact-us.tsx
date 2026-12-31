"use client";

import { useState } from "react";
import { Mail, MapPin, Phone, Send, LoaderCircle } from "lucide-react";
import { toast } from "react-toastify";
import { api } from "@/lib/api";
import {
  submitContactMessage,
  validateContactForm,
  type ContactFormErrors,
  type ContactFormInput,
} from "@/lib/contact";

const INITIAL_VALUES: ContactFormInput = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

function ContactInformation() {
  return (
    <aside className="rounded-2xl bg-[#172B43] p-6 text-white sm:p-8">
      <p className="text-sm font-bold uppercase tracking-[0.16em] text-rose-200">Contact information</p>
      <h3 className="mt-3 text-2xl font-bold">We’re here to help</h3>
      <p className="mt-3 leading-7 text-slate-300">
        Send us a message and our team will follow up using the email address you provide.
      </p>
      <div className="mt-8 space-y-5">
        <div className="flex items-start gap-3">
          <Mail className="mt-0.5 size-5 shrink-0 text-rose-300" aria-hidden="true" />
          <div>
            <p className="font-semibold">Email</p>
            <p className="mt-1 text-sm leading-6 text-slate-300">Use the contact form to reach support.</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Phone className="mt-0.5 size-5 shrink-0 text-rose-300" aria-hidden="true" />
          <div>
            <p className="font-semibold">Phone</p>
            <p className="mt-1 text-sm leading-6 text-slate-300">A public support number is not currently listed.</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <MapPin className="mt-0.5 size-5 shrink-0 text-rose-300" aria-hidden="true" />
          <div>
            <p className="font-semibold">Support</p>
            <p className="mt-1 text-sm leading-6 text-slate-300">For urgent medical needs, contact a local healthcare provider.</p>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function ContactUs() {
  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (field: keyof ContactFormInput, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateContactForm(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      await submitContactMessage(values, (payload) => api.post("/contact", payload));
      setValues(INITIAL_VALUES);
      toast.success("Your message has been sent. Thank you for getting in touch.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send your message. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const fieldClass = "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-crimson-600 focus:ring-2 focus:ring-crimson-100";

  return (
    <section id="contact" className="bg-slate-50 px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <div className="mb-9 max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-wider text-crimson-700">Contact us</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Get in Touch</h2>
          <p className="mt-3 leading-7 text-slate-600">
            Have a question or need help using Blood Donation Application? Send us a message and we’ll be glad to assist.
          </p>
        </div>
        <div className="grid gap-6 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[0.85fr_1.15fr] md:gap-8 md:p-6 lg:p-8">
          <ContactInformation />
          <form onSubmit={handleSubmit} noValidate className="space-y-4 p-1 sm:p-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="contact-name" className="text-sm font-semibold text-slate-800">Name</label>
                <input id="contact-name" name="name" autoComplete="name" required maxLength={100} value={values.name} onChange={(event) => updateField("name", event.target.value)} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "contact-name-error" : undefined} className={fieldClass} />
                {errors.name && <p id="contact-name-error" className="mt-1 text-xs text-red-700">{errors.name}</p>}
              </div>
              <div>
                <label htmlFor="contact-email" className="text-sm font-semibold text-slate-800">Email</label>
                <input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={254} value={values.email} onChange={(event) => updateField("email", event.target.value)} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "contact-email-error" : undefined} className={fieldClass} />
                {errors.email && <p id="contact-email-error" className="mt-1 text-xs text-red-700">{errors.email}</p>}
              </div>
            </div>
            <div>
              <label htmlFor="contact-subject" className="text-sm font-semibold text-slate-800">Subject</label>
              <input id="contact-subject" name="subject" required maxLength={200} value={values.subject} onChange={(event) => updateField("subject", event.target.value)} aria-invalid={Boolean(errors.subject)} aria-describedby={errors.subject ? "contact-subject-error" : undefined} className={fieldClass} />
              {errors.subject && <p id="contact-subject-error" className="mt-1 text-xs text-red-700">{errors.subject}</p>}
            </div>
            <div>
              <label htmlFor="contact-message" className="text-sm font-semibold text-slate-800">Message</label>
              <textarea id="contact-message" name="message" required maxLength={5000} rows={6} value={values.message} onChange={(event) => updateField("message", event.target.value)} aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? "contact-message-error" : undefined} className={`${fieldClass} resize-y`} />
              {errors.message && <p id="contact-message-error" className="mt-1 text-xs text-red-700">{errors.message}</p>}
            </div>
            <button type="submit" disabled={isSubmitting} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-crimson-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-crimson-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-65">
              {isSubmitting ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <Send className="size-4" aria-hidden="true" />}
              {isSubmitting ? "Sending..." : "Send message"}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
