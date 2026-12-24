"use client";

import { cn } from "@/lib/utils";

export function SectionTitle({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="mb-12">
      <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold crimson-600 tracking-tight mb-4">
        {title}
      </h2>
      <p className="text-lg text-slate-600 leading-relafter">
        {description}
      </p>
    </div>
  );
}