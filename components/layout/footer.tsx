"use client";

import * as React from "react";
import { Mail, Phone, Globe } from "lucide-react";

const FOOTER_LINKS = [
  { href: "/", label: "Home", key: "home" },
  { href: "/donation-requests", label: "Donation Requests", key: "donations" },
  { href: "/search-donors", label: "Search Donors", key: "search" },
  { href: "/about", label: "About", key: "about" },
  { href: "/contact", label: "Contact", key: "contact" },
];

const SOCIAL_LINKS = [
  { href: "mailto:info@blooddonation.app", label: "Email", key: "email", icon: Mail },
  { href: "tel:+1-800-222-0123", label: "Phone", key: "phone", icon: Phone },
  { href: "/", label: "GitHub", key: "github" },
  { href: "/", label: "Twitter", key: "twitter" },
];

export function Footer() {
  return (
    <footer
      className="border-t border-border/50 bg-white/90 backdrop-blur-md py-12 crimson-50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* Branding Column */}
          <div key="brand" className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <rect
                width={32}
                height={32}
                rx={6}
                fill="hsl(var(--crimson-600))"
                className="group-hover:shadow-crimson/20 transition-shadow"
              />
              <text
                x={0}
                y={"0.3em"}
                textAnchor="middle"
                dominantBaseline="middle"
                className="text-xl font-bold text-crimson-600"
              >
                BD
              </text>
              <text
                x={0}
                y={1.1}
                textAnchor="middle"
                dominantBaseline="middle"
                className="text-base text-slate-600"
              >
                Donation
              </text>
            </div>
            <p
              className="text-sm text-slate-500 leading-relafter mt-2 [&_a]:text-crimson-600 [&_a]:underline [&_a]:transition-colors"
            >
              A platform connecting blood donors with recipients/hospitals. {" "}
              Enable donation requests, inventory tracking, appointment scheduling,
              and admin oversight.
            </p>
          </div>

          {/* Navigation Column */}
          <div key="nav" className="col-span-2">
            <h4 className="text-sm font-medium text-slate-600 uppercase tracking-wider mb-4">
              Navigation
            </h4>
            <ul className="space-y-2">
              {FOOTER_LINKS.map((link) => (
                <li key={link.key}>
                  <a
                    href={link.href}
                    className="text-sm text-slate-500 hover:text-crimson-600 transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Useful Links Column */}
          <div key="useful" className="col-span-1">
            <h4
              className="text-sm font-medium text-slate-600 uppercase tracking-wider mb-4"
            >
              Useful Links
            </h4>
            <ul className="space-y-2">
              {FOOTER_LINKS
                .filter((link) => link.key !== "home")
                .map((link) => (
                  <li key={link.key}>
                    <a
                      href={link.href}
                      className="text-sm text-slate-500 hover:text-crimson-600 transition-colors"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
            </ul>
          </div>

          {/* Contact Column */}
          <div key="contact" className="col-span-1">
            <h4
              className="text-sm font-medium text-slate-600 uppercase tracking-wider mb-4"
            >
              Contact
            </h4>
            <ul className="space-y-3">
              <li className="flex items-center gap-2 text-sm text-slate-500">
                <Mail className="size-4" /> info@blooddonation.app
              </li>
              <li className="flex items-center gap-2 text-sm text-slate-500">
                <Phone className="size-4" /> +1 (800) 222-0123
              </li>
              <li className="flex items-center gap-2 text-sm text-slate-500">
                <Globe className="size-4" /> Global availability
              </li>
            </ul>
          </div>
        </div>

        {/* Social Links Row */}
        <div
          className="mt-8 pt-8 border-t border-border/50 flex flex-col md:flex-row justify-between items-center gap-4"
        >
          <p
            className="text-sm text-slate-500 [&_a]:text-crimson-600 [&_a]:underline [&_a]:transition-colors"
          >
            2024 Blood Donation Application. All rights reserved.
          </p>
          <div
            className="flex items-center gap-3"
            aria-label="Social media links"
          >
            {SOCIAL_LINKS.map((social) => (
              <a
                key={social.key}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                className="size-5 transition-transform duration-200 hover:scale-105 hover:text-crimson-600"
              >
                {social.icon && <social.icon className="size-full" />}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}