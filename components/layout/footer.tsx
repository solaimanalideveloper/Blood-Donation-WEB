"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HeartPulse } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

const FOOTER_LINKS = [
  { href: "/", label: "Home", key: "home" },
  { href: "/donation-requests", label: "Donation Requests", key: "donations" },
  { href: "/search-donors", label: "Search Donors", key: "search" },
  { href: "/contact", label: "Contact", key: "contact" },
];

export function Footer() {
  const pathname = usePathname();
  const { isAuthenticated } = useAuth();
  const isDashboardRequestDetail = pathname.startsWith("/donation-requests/");
  const hidePublicFooter =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname.startsWith("/dashboard") ||
    (pathname === "/search-donors" && isAuthenticated) ||
    (pathname === "/donation-requests" && isAuthenticated);

  if (hidePublicFooter) {
    return null;
  }

  return (
    <footer
      className={`border-t border-border/50 bg-white/90 py-12 crimson-50 backdrop-blur-md ${
        isDashboardRequestDetail ? "lg:ml-[256px]" : ""
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {/* Branding Column */}
          <div key="brand" className="md:col-span-1">
            <div className="flex items-center gap-3 mb-4">
              <span className="flex size-9 items-center justify-center rounded-lg bg-crimson-700 text-sm font-bold text-white">BD</span>
              <span className="font-bold text-slate-950">Blood Donation</span>
            </div>
            <p
              className="mt-2 text-sm leading-relaxed text-slate-500 [&_a]:text-crimson-600 [&_a]:underline [&_a]:transition-colors"
            >
              A platform connecting blood donors with recipients/hospitals. {" "}
              Enable donation requests, inventory tracking, appointment scheduling,
              and admin oversight.
            </p>
          </div>

          {/* Navigation Column */}
          <div key="nav" className="col-span-1">
            <h4 className="text-sm font-medium text-slate-600 uppercase tracking-wider mb-4">
              Navigation
            </h4>
            <ul className="space-y-2">
              {FOOTER_LINKS.map((link) => (
                <li key={link.key}>
                  <Link
                    href={link.href}
                    className="text-sm text-slate-500 hover:text-crimson-600 transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Account Links */}
          <div key="community" className="col-span-1">
            <h4 className="text-sm font-medium text-slate-600 uppercase tracking-wider mb-4">
              Community
            </h4>
            <div className="space-y-3">
              {isAuthenticated ? (
                <Link href="/dashboard" className="flex items-center gap-2 text-sm text-slate-600 hover:text-crimson-700">
                  <HeartPulse className="size-4" aria-hidden="true" />
                  Open dashboard
                </Link>
              ) : (
                <>
                  <Link href="/login" className="block text-sm text-slate-600 hover:text-crimson-700">
                    Sign in
                  </Link>
                  <Link href="/register" className="block text-sm text-slate-600 hover:text-crimson-700">
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Social Links Row */}
        <div
          className="mt-8 pt-8 border-t border-border/50 flex flex-col md:flex-row justify-between items-center gap-4"
        >
          <p
            className="text-sm text-slate-500 [&_a]:text-crimson-600 [&_a]:underline [&_a]:transition-colors"
          >
            2026 Blood Donation Application. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}