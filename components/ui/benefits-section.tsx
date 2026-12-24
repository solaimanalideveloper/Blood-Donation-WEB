"use client";

import { cn } from "@/lib/utils";

const benefits = [
  {
    title: "Save Lives",
    description:
      "Your single blood donation can save up to three lives. Every two seconds, someone in the world needs a blood transfusion.",
  },
  {
    title: "Health Benefits",
    description:
      "Donating blood can help reduce iron overload, stimulate blood cell production, and improve cardiovascular health.",
  },
  {
    title: "Free Health Checkup",
    description:
      "Every donor receives a free health screening including blood pressure, pulse, and hemoglobin level checks.",
  },
  {
    title: "Community Impact",
    description:
      "Join a community of life-savers and help maintain a stable blood supply for your local hospitals and emergency services.",
  },
];

export function BenefitsSection() {
  return (
    <div className="max-w-6xl mx-auto">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-6">
        {benefits.map((benefit) => (
          <div
            key={benefit.title}
            className="bg-white rounded-xl p-6 border border-border/50 hover:border-crimson-200 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-crimson-100 mx-auto flex items-center justify-center mb-4">
              <div className="text-crimson-400 text-2xl">{benefit.title[0]}</div>
            </div>
            <h3 className="text-xl font-medium crimson-600 mb-2">{benefit.title}</h3>
            <p className="text-slate-600 leading-relafter">{benefit.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}