"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "../../hooks/useAuth";
import { SectionTitle } from "../ui/section-title";

interface DashboardLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export function DashboardLayout({ children, title = "Dashboard" }: DashboardLayoutProps) {
  const { isAuthenticated, user, role } = useAuth();

  return (
    <div className="min-h-screen bg-white/90 backdrop-blur-md">
      <header className="sm:hidden border-b sm:border-border/50 bg-white sticky top-0 z-50 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold text-crimson-600">BD Donation</span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        {title && (
          <div className="mb-6">
            <SectionTitle title={title} description="Dashboard" />
          </div>
        )}
        {children}
      </main>

      <footer className="mt-8 bg-crimson-50 rounded-t-xl p-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-sm text-slate-500">
            2024 Blood Donation Application. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
