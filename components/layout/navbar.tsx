"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Droplet, Menu, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export function Navbar() {
  const { isLoading, isAuthenticated, user, signOut } = useAuth();
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const hidePublicNavbar =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname.startsWith("/dashboard") ||
    (pathname === "/search-donors" && isAuthenticated) ||
    (pathname === "/donation-requests" && isAuthenticated) ||
    pathname.startsWith("/donation-requests/");

  if (hidePublicNavbar) {
    return null;
  }

  const isHome = pathname === "/";
  const publicLinks = [
    { href: "/", label: "Home" },
    ...(isHome ? [{ href: "/#how-it-works", label: "How it works" }] : []),
    { href: "/donation-requests", label: "Requests" },
    { href: "/search-donors", label: "Find donors" },
    { href: "/hospitals", label: "Hospitals" },
    { href: "/contact", label: "Contact" },
  ];

  const handleSignOut = async () => {
    setSignOutError(null);
    try {
      await signOut();
      setIsMenuOpen(false);
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : "Unable to sign out.");
    }
  };

  return (
    <header className={`sticky top-0 z-50 border-b shadow-sm backdrop-blur ${
      isHome
        ? "border-crimson-800/30 bg-crimson-700 text-white"
        : "border-border/70 bg-white/95"
    }`}>
      <nav aria-label="Main navigation" className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="flex min-h-[68px] items-center justify-between gap-4">
          <Link
            href="/"
            className={`flex shrink-0 items-center gap-2 text-lg font-extrabold tracking-tight ${
              isHome ? "text-white" : "text-slate-950"
            }`}
          >
            <span className={`flex size-9 items-center justify-center rounded-xl ${
              isHome ? "bg-white/15 text-white" : "bg-crimson-700 text-white"
            }`} aria-hidden="true">
              <Droplet className="size-5 fill-current" />
            </span>
            <span>Blood Donation</span>
          </Link>

          <div className="hidden items-center gap-6 md:flex">
            {publicLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={pathname === link.href || (isHome && link.href === "/") ? "page" : undefined}
                className={`rounded-md px-2.5 py-2 text-sm font-semibold transition ${
                  isHome
                    ? pathname === link.href || (isHome && link.href === "/")
                      ? "bg-white/15 text-white"
                      : "text-white/85 hover:bg-white/10 hover:text-white"
                    : pathname === link.href
                      ? "bg-crimson-50 text-crimson-800"
                      : "text-slate-700 hover:text-crimson-700"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="hidden items-center gap-3 md:flex">
            {isLoading ? (
              <span className={`text-sm ${isHome ? "text-white/80" : "text-slate-500"}`} aria-live="polite">Checking session...</span>
            ) : isAuthenticated ? (
              <>
                <span className={`max-w-40 truncate text-sm ${isHome ? "text-white/85" : "text-slate-600"}`}>{user?.email}</span>
                <Link href="/dashboard" className={`text-sm font-semibold hover:underline ${isHome ? "text-white" : "text-crimson-700"}`}>
                  Dashboard
                </Link>
                <button onClick={() => void handleSignOut()} className={`text-sm font-semibold ${isHome ? "text-white/85 hover:text-white" : "text-slate-700 hover:text-crimson-700"}`}>
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className={`text-sm font-semibold ${isHome ? "text-white/90 hover:text-white" : "text-slate-700 hover:text-crimson-700"}`}>
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${
                    isHome
                      ? "bg-white text-crimson-800 shadow-sm hover:bg-crimson-50"
                      : "bg-crimson-600 text-white hover:bg-crimson-700"
                  }`}
                >
                  {isHome ? "Donate now" : "Register"}
                  {isHome && <ArrowRight className="size-4" aria-hidden="true" />}
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className={`rounded-md p-2 md:hidden ${
              isHome ? "text-white hover:bg-white/10" : "text-slate-700 hover:bg-crimson-50"
            }`}
            aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            {isMenuOpen ? <X aria-hidden="true" size={22} /> : <Menu aria-hidden="true" size={22} />}
          </button>
        </div>

        {isMenuOpen && (
          <div id="mobile-navigation" className={`space-y-1 border-t py-3 md:hidden ${
            isHome ? "border-white/20" : "border-border/70"
          }`}>
            {publicLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsMenuOpen(false)}
                aria-current={pathname === link.href || (isHome && link.href === "/") ? "page" : undefined}
                className={`block rounded-md px-3 py-2 text-sm font-medium ${
                  isHome
                    ? pathname === link.href || (isHome && link.href === "/")
                      ? "bg-white/15 text-white"
                      : "text-white/85 hover:bg-white/10 hover:text-white"
                    : pathname === link.href
                      ? "bg-crimson-50 text-crimson-800"
                      : "text-slate-700 hover:bg-crimson-50 hover:text-crimson-700"
                }`}
              >
                {link.label}
              </Link>
            ))}
            {isLoading ? (
              <p className={`px-3 py-2 text-sm ${isHome ? "text-white/80" : "text-slate-500"}`}>Checking session...</p>
            ) : isAuthenticated ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setIsMenuOpen(false)}
                  className={`block rounded-md px-3 py-2 text-sm font-medium ${isHome ? "text-white" : "text-crimson-700"}`}
                >
                  Dashboard
                </Link>
                <button
                  onClick={() => void handleSignOut()}
                  className={`block w-full rounded-md px-3 py-2 text-left text-sm font-medium ${isHome ? "text-white/90" : "text-slate-700"}`}
                >
                  Sign out
                </button>
              </>
            ) : (
              <div className="flex gap-4 px-3 py-2">
                <Link href="/login" onClick={() => setIsMenuOpen(false)} className={`text-sm font-medium ${isHome ? "text-white/90" : "text-slate-700"}`}>
                  Sign in
                </Link>
                <Link href="/register" onClick={() => setIsMenuOpen(false)} className={`text-sm font-semibold ${isHome ? "text-white" : "text-crimson-700"}`}>
                  {isHome ? "Donate now" : "Register"}
                </Link>
              </div>
            )}
          </div>
        )}
        {signOutError && (
          <p className="border-t border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
            {signOutError}
          </p>
        )}
      </nav>
    </header>
  );
}
