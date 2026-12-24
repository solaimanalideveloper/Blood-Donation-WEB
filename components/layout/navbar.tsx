"use client";

import Link from "next/link";
import * as React from "react";
import { User, LogOut } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";

const NAV_LINKS = [
  { href: "/", label: "Home", roles: ["public"] },
  { href: "/donation-requests", label: "Donation Requests", roles: ["public"] },
  { href: "/search-donors", label: "Search Donors", roles: ["public"] },
];

const USER_ROLES = ["donor", "recipient", "hospital", "admin"];

export function Navbar() {
  const { isAuthenticated, user, role, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [showUserDropdown, setShowUserDropdown] = React.useState(false);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent | null) => {
      const navbarElement = document.querySelector<HTMLElement>("[data-navbar]");
      if (navbarElement && navbarElement.contains(event?.target as Node)) {
        setShowUserDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const renderDesktopLinks = () => {
    return NAV_LINKS.map((link) => {
      const isPublic = link.roles.includes("public");
      const shouldShow = isPublic || (!isAuthenticated && !USER_ROLES.includes(user?.role ?? ""));
      if (!shouldShow) return null;
      return React.createElement(
        Link,
        { key: link.href, href: link.href, className: "text-sm font-medium text-slate-600 hover:text-crimson-600 transition-colors" },
        link.label
      );
    });
  };

  const renderDesktop = () => {
    return React.createElement(
      "div",
      { className: "hidden w-full flex items-center gap-8 sm:flex lg:flex" },
      renderDesktopLinks()
    );
  };

  const renderMobileMenu = () => {
    return React.createElement(
      "div",
      {
        className:
          "fixed inset-0 z-40 bg-white/95 backdrop-blur-md border-r border-border/50 flex flex-col items-center justify-center gap-8 py-16",
        "aria-labelledby": "mobile-nav-title",
      },
      React.createElement(
        "button",
        {
          type: "button",
          className:
            "absolute top-4 right-4 p-2 rounded-full hover:bg-crimson-50 hover:text-crimson-600 transition-colors",
          onClick: () => setMobileMenuOpen(false),
          "aria-label": "Close menu",
        },
        React.createElement("svg", {
          className: "w-5 h-5",
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 2,
          strokeLinecap: "round",
          strokeLinejoin: "round",
          children: [
            React.createElement("line", { x1: 18, y1: 6, x2: 6, y2: 18 }),
            React.createElement("line", { x1: 18, y1: 6, x2: 6, y2: 18 }),
            React.createElement("line", { x1: 18, y1: 18, x2: 6, y2: 18 }),
          ],
        }),
        React.createElement("h2", { id: "mobile-nav-title", className: "text-xl font-medium text-crimson-600 mb-6" }, "Navigation")
      ),
      React.createElement(
        "Link",
        {
          href: "/",
          className:
            "text-base font-medium text-crimson-600 hover:text-crimson-500 transition-colors mb-4",
          onClick: () => setMobileMenuOpen(false),
        },
        "Home"
      ),
      React.createElement(
        "Link",
        {
          href: "/donation-requests",
          className:
            "text-base font-medium text-slate-700 hover:text-crimson-600 transition-colors mb-4",
          onClick: () => setMobileMenuOpen(false),
        },
        "Donation Requests"
      ),
      React.createElement(
        "Link",
        {
          href: "/search-donors",
          className:
            "text-base font-medium text-slate-700 hover:text-crimson-600 transition-colors mb-4",
          onClick: () => setMobileMenuOpen(false),
        },
        "Search Donors"
      ),
      isAuthenticated && (
        React.createElement(
          "Link",
          {
            href: "/dashboard",
            className:
              "text-base font-medium text-slate-700 hover:text-crimson-600 transition-colors mb-4",
            onClick: () => setMobileMenuOpen(false),
          },
          "Dashboard"
        )
      ),
      isAuthenticated ? (
        React.createElement(
          "button",
          {
            onClick: () => {
              setMobileMenuOpen(false);
              signOut();
            },
            className:
              "text-base font-medium text-slate-700 hover:text-crimson-600 transition-colors",
            "aria-label": "Logout",
          },
          "Logout"
        )
      ) : (
        React.createElement(
          React.Fragment,
          null,
          React.createElement(
            "Link",
            {
              href: "/login",
              className:
                "text-base font-medium text-crimson-600 hover:text-crimson-500 transition-colors mb-4",
              onClick: () => setMobileMenuOpen(false),
            },
            "Login"
          ),
          React.createElement(
            "Link",
            {
              href: "/register",
              className:
                "text-base font-medium text-crimson-500 hover:text-crimson-400 transition-colors mb-4",
              onClick: () => setMobileMenuOpen(false),
            },
            "Register"
          )
        )
      )
    );
  };

  const renderAuthArea = () => {
    if (!isAuthenticated) {
      return React.createElement(
        "div",
        { className: "relative group" },
        React.createElement(
          Link,
          {
            href: "/login",
            className:
              "text-sm font-medium text-crimson-600 hover:text-crimson-500 transition-colors",
            "aria-label": "Login",
          },
          "Login"
        ),
        React.createElement(
          Link,
          {
            href: "/register",
            className:
              "text-sm font-medium text-crimson-500 hover:text-crimson-400 transition-colors ml-2",
            "aria-label": "Register",
          },
          "Register"
        )
      );
    } else {
      return React.createElement(
        "div",
        { className: "relative group" },
        React.createElement(
          "button",
          {
            type: "button",
            className:
              "flex items-center gap-2 rounded-full border-2 border-white/50 hover:border-crimson-300 transition-colors",
            onClick: () => setShowUserDropdown(!showUserDropdown),
            "aria-haspopup": "true",
            "aria-label": "User menu",
          },
          React.createElement(User, { className: "size-5 text-crimson-500" })
        ),
        showUserDropdown && React.createElement(
          "div",
          {
            className:
              "absolute right-0 mt-2 w-64 rounded-lg border border-border bg-white shadow-lg z-50",
            role: "menu",
            "aria-label": "User menu",
          },
          React.createElement(
            "div",
            { className: "px-4 py-2 text-sm font-medium text-slate-700" },
            user?.email || "User"
          ),
          React.createElement(
            "ul",
            { className: "py-2" },
            React.createElement(
              "li",
              null,
              React.createElement(
                Link,
                {
                  href: "/dashboard",
                  className:
                    "block rounded-sm px-3 py-2 text-sm text-slate-600 hover:bg-crimson-50 hover:text-crimson-600 transition-colors",
                  "aria-label": "Dashboard",
                },
                "Dashboard"
              )
            ),
            React.createElement(
              "button",
              {
                onClick: () => {
                  setShowUserDropdown(false);
                  signOut();
                },
                className:
                  "block rounded-sm px-3 py-2 text-sm text-slate-600 hover:bg-crimson-100 hover:text-crimson-600 transition-colors",
                "aria-label": "Logout",
              },
              "Logout"
            )
          )
        )
      );
    }
  };

  return React.createElement(
    "nav",
    {
      "data-navbar": "",
      className:
        "fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-b border-border/50 shadow-sm crimson-100/50 transition-all duration-300",
    },
    React.createElement(
      "div",
      { className: "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" },
      React.createElement(
        "div",
        { className: "flex items-center justify-between h-16" },
        React.createElement(
          "div",
          { className: "relative flex items-center gap-2" },
          React.createElement(
            Link,
            { href: "/", className: "group" },
            React.createElement("rect", {
              width: 32,
              height: 32,
              rx: 6,
              fill: "hsl(var(--crimson-600))",
              className: "group-hover:shadow-crimson/20 transition-shadow",
            }),
            React.createElement(
              "text",
              {
                x: 0,
                y: 0,
                textAnchor: "middle",
                dominantBaseline: "middle",
                className: "text-xs font-medium tracking-wider text-white group-hover:text-opacity-100",
              },
              "BD"
            ),
            React.createElement(
              "text",
              {
                x: 0,
                y: 8,
                textAnchor: "middle",
                dominantBaseline: "middle",
                className: "text-xs font-medium text-crimson-800 opacity-90",
              },
              "Donation"
            )
          )
        ),
        renderDesktop()
      ),
      React.createElement(
        "div",
        { className: "flex items-center gap-3" },
        renderAuthArea()
      )
    )
  );
}