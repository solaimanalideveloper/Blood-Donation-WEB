"use client";

import { cn } from "@/lib/utils";

const stats = [
  { number: "1.9M", label: "Donors This Year" },
  { number: "3", label: "Lives Saved" },
  { number: "10K", label: "Monthly Requests" },
  { number: "24h", label: "Response Time" },
];

export function StatsGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 max-w-6xl mx-auto">
      {stats.map((stat) => (
        <div
          key={stat.number}
          className="bg-crimson-50 rounded-xl p-6 text-center border border-border/50 hover:border-crimson-200 transition-colors"
        >
          <div className="text-5xl md:text-6xl lg:text-7xl font-bold crimson-600 mb-2">
            {stat.number}
          </div>
          <div className="text-sm text-slate-500 mb-1">{stat.label}</div>
          <div className="w-8 h-8 rounded-full bg-crimson-100 mx-auto flex items-center justify-center mt-2">
            <div className="text-crimson-400 text-2xl">I</div>
          </div>
        </div>
      ))}
    </div>
  );
}