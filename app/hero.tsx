import Link from "next/link";
import { ArrowRight, Droplet, MapPin, Search } from "lucide-react";

function DonationIllustration() {
  return (
    <div
      role="img"
      aria-label="Illustration of a donor giving blood"
      className="relative mx-auto aspect-[1.13] w-full max-w-[650px] overflow-hidden rounded-[2rem] bg-[#fff0e5] shadow-[0_28px_70px_-35px_rgba(114,31,24,0.38)]"
    >
      <div className="absolute -left-16 top-16 size-64 rounded-full bg-white/70 blur-2xl" aria-hidden="true" />
      <div className="absolute -right-10 top-12 size-48 rounded-full bg-crimson-100/70 blur-2xl" aria-hidden="true" />
      <svg viewBox="0 0 640 520" className="absolute inset-0 size-full" aria-hidden="true">
        <path d="M0 380c100-40 165-24 244 18 98 52 159 32 250-8 61-27 102-23 146-8v138H0z" fill="#eadbd5" />
        <path d="M0 457c103-28 173-18 251 8 118 39 230 19 389-19v74H0z" fill="#c92d2e" />
        <path d="M0 488c95-18 169-10 247 8 118 27 230 13 393-19v43H0z" fill="#a7191b" />

        <g fill="#e54838">
          <circle cx="92" cy="93" r="10" />
          <circle cx="536" cy="86" r="6" />
          <circle cx="585" cy="205" r="11" />
          <circle cx="148" cy="240" r="7" />
        </g>
        <g fill="#85b9c9">
          <path d="M173 116h8v18h18v8h-18v18h-8v-18h-18v-8h18z" />
          <path d="M524 151h8v18h18v8h-18v18h-8v-18h-18v-8h18z" />
          <path d="M466 75h7v15h15v7h-15v15h-7V97h-15v-7h15z" />
        </g>

        <g stroke="#667b8b" strokeLinecap="round" strokeWidth="7">
          <path d="M244 146v274" />
          <path d="M220 420h50" />
          <path d="M244 148h47" />
        </g>
        <path d="M267 149h39l-2 77c-1 14-9 22-18 22s-17-8-18-22z" fill="#fff" stroke="#8ab7c6" strokeWidth="5" />
        <path d="M272 187h29v38c0 11-5 17-14 17s-15-6-15-17z" fill="#d93a31" />
        <path d="M286 248v39c0 23 14 32 23 45 8 11 8 24 2 37" fill="none" stroke="#d93a31" strokeLinecap="round" strokeWidth="5" />

        <g>
          <path d="M419 242c0-22 16-39 37-39h12c21 0 37 17 37 39v133h-86z" fill="#77adbb" />
          <path d="M387 352h155c8 0 14 6 14 14v10H375v-10c0-8 5-14 12-14" fill="#527e8b" />
          <path d="M400 375v76m124-76v76m-136 4h147" fill="none" stroke="#6d8993" strokeLinecap="round" strokeWidth="10" />
          <path d="M423 451h-18m136 0h-18" stroke="#6d8993" strokeLinecap="round" strokeWidth="10" />
        </g>

        <g>
          <path d="M345 221c-4-21 7-43 29-48 21-5 43 9 47 31 4 22-9 41-30 45-22 4-42-7-46-28" fill="#f3b99d" />
          <path d="M342 211c-8-18 3-40 24-45 11-15 33-13 43-1 18 1 27 14 23 30-7-6-14-10-25-10-7 11-22 17-39 17-7 0-17 3-26 9" fill="#542f32" />
          <circle cx="385" cy="219" r="2.5" fill="#3c2929" />
          <path d="M383 232c5 4 11 4 16 0" fill="none" stroke="#9e5348" strokeLinecap="round" strokeWidth="2.5" />
          <path d="M357 248c-10 16-15 45-13 77l43 28 38-42c-8-31-13-52-28-67-11 13-27 14-40 4" fill="#fff" />
          <path d="M357 248c13 10 29 9 40-4l11 30-24 26-28-24z" fill="#77adbb" />
          <path d="M357 264c-24 7-43 25-53 53l44 16 20-30" fill="#f3b99d" />
          <path d="M348 332c-2 23 3 35 23 41l39-33-10-30-28 25-24-11" fill="#f3b99d" />
          <path d="M348 331c-16 17-33 34-51 49-11 10-17 20-16 31 1 6 8 8 13 4l46-32c17-13 31-23 45-37" fill="#394b5b" />
          <path d="M380 350c-7 27-9 61-12 94l-2 12c-1 9 6 14 15 11l29-12c8-4 11-11 9-20l-8-61 20-44" fill="#394b5b" />
          <path d="M365 455h27c10 0 14 8 10 16l-7 8h-43c-7 0-8-6-5-11z" fill="#f3b99d" />
          <path d="M407 450l27 2c10 1 13 8 7 15l-8 8-42-4c-6-1-8-7-4-11z" fill="#f3b99d" />
          <path d="M443 270c-17 9-28 27-28 49 1 16 10 27 27 35l23-13-7-53c-3-15-7-22-15-18" fill="#f3b99d" />
          <path d="M432 300c14 4 28 8 43 11" fill="none" stroke="#f3b99d" strokeLinecap="round" strokeWidth="13" />
          <circle cx="477" cy="311" r="8" fill="#f3b99d" />
        </g>

        <g fill="#b8372f">
          <path d="M83 436c-6-27-4-50 9-71 12 23 10 45-9 71" />
          <path d="M96 443c1-25 12-45 35-58-4 25-15 43-35 58" />
          <path d="M551 439c-3-27 4-48 21-66 7 25 1 47-21 66" />
          <path d="M568 443c8-25 23-42 48-49-9 23-25 39-48 49" />
        </g>
      </svg>

      <div className="absolute bottom-5 left-5 flex items-center gap-3 rounded-xl border border-white/80 bg-white/95 p-3.5 shadow-lg backdrop-blur sm:bottom-7 sm:left-7 sm:p-4">
        <span className="flex size-11 items-center justify-center rounded-full bg-crimson-50 text-crimson-700">
          <Droplet className="size-5 fill-current" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-bold text-slate-900">A little time. A lasting impact.</p>
          <p className="mt-0.5 text-xs text-slate-500">Find a request near you</p>
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section className="overflow-hidden bg-white">
      <div className="mx-auto grid min-h-[620px] max-w-[1440px] items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[0.86fr_1.14fr] lg:gap-8 lg:px-10 lg:py-12">
        <div className="relative z-10 py-8 lg:py-12">
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-crimson-100 bg-crimson-50 px-3.5 py-2 text-sm font-semibold text-crimson-800">
            <span className="size-2 rounded-full bg-crimson-600" aria-hidden="true" />
            Give hope. Give blood.
          </p>
          <h1 className="max-w-2xl text-balance text-4xl font-extrabold leading-[1.04] tracking-tight text-slate-950 sm:text-6xl xl:text-7xl">
            Your donation
            <br />
            can <span className="text-crimson-700">save a life.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600 sm:text-xl">
            Join our mission to connect blood donors with people in urgent need.
            Every drop counts.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/register"
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-crimson-700 px-7 py-3.5 font-bold text-white shadow-lg shadow-crimson-900/15 transition hover:-translate-y-0.5 hover:bg-crimson-800"
            >
              Donate now
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/#how-it-works"
              className="inline-flex min-h-[52px] items-center justify-center rounded-full border border-slate-200 bg-white px-7 py-3.5 font-bold text-crimson-700 shadow-sm transition hover:border-crimson-200 hover:bg-crimson-50"
            >
              Learn how it works
            </Link>
          </div>
          <div className="mt-9 flex flex-wrap gap-x-7 gap-y-3 border-t border-slate-100 pt-5 text-sm font-medium text-slate-600">
            <Link href="/search-donors" className="inline-flex items-center gap-2 hover:text-crimson-800">
              <Search className="size-4 text-crimson-700" aria-hidden="true" />
              Search available donors
            </Link>
            <Link href="/donation-requests" className="inline-flex items-center gap-2 hover:text-crimson-800">
              <MapPin className="size-4 text-crimson-700" aria-hidden="true" />
              View blood requests
            </Link>
          </div>
        </div>

        <div className="relative py-4 lg:py-0">
          <div className="absolute -right-8 top-8 size-24 rounded-full border-[18px] border-crimson-50" aria-hidden="true" />
          <DonationIllustration />
        </div>
      </div>
    </section>
  );
}
