"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function CtaSection() {
  return (
    <div className="mx-auto max-w-7xl rounded-xl bg-crimson-800 px-6 py-10 text-white sm:px-10 lg:flex lg:items-center lg:justify-between">
      <div>
        <p className="text-sm font-bold uppercase tracking-wider text-crimson-100">Ready to help?</p>
        <h2 className="mt-2 text-3xl font-bold">Join the blood donation community</h2>
      </div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row lg:mt-0">
        <Link
          href="/register"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-white px-5 py-2.5 font-semibold text-crimson-800 hover:bg-crimson-50"
        >
          Create account
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
        <Link
          href="/donation-requests"
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-crimson-300 px-5 py-2.5 font-semibold text-white hover:bg-crimson-700"
        >
          View requests
        </Link>
      </div>
    </div>
  );
}