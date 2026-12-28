"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  ChevronDown,
  CircleDollarSign,
  Droplet,
  FileHeart,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  UserRound,
  X,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

interface DashboardLayoutProps {
  children: React.ReactNode;
  title?: string;
  showFooter?: boolean;
}

const donorNavigation = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/profile", label: "My Profile", icon: UserRound },
  { href: "/dashboard/my-donation-requests", label: "My Donation Requests", icon: FileHeart },
  { href: "/dashboard/create-donation-request", label: "Create Donation Request", icon: Droplet },
  { href: "/search-donors", label: "Find Donors", icon: Search },
  { href: "/dashboard/funding", label: "Funding", icon: CircleDollarSign },
];

const volunteerNavigation = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/all-blood-donation-request", label: "All Blood Donation Requests", icon: FileHeart },
  { href: "/dashboard/profile", label: "My Profile", icon: UserRound },
];

const adminNavigation = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/admin/users", label: "All Users", icon: UserRound },
  { href: "/dashboard/admin/requests", label: "All Donation Requests", icon: FileHeart },
  { href: "/dashboard/admin/donation-requests", label: "Admin Donation Requests", icon: Droplet },
  { href: "/dashboard/admin/hospitals", label: "Hospital Management", icon: HeartPulse },
  { href: "/dashboard/profile", label: "My Profile", icon: UserRound },
];

export function DashboardLayout({ children, title = "Overview", showFooter = true }: DashboardLayoutProps) {
  const { user, signOut } = useAuth();
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  const navigation = user?.role === "admin"
    ? adminNavigation
    : user?.role === "volunteer"
    ? volunteerNavigation
    : user?.role === "donor"
      ? donorNavigation
      : [
        { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
        { href: "/dashboard/profile", label: "My Profile", icon: UserRound },
        { href: "/donation-requests", label: "Donation Requests", icon: FileHeart },
        { href: "/search-donors", label: "Find Donors", icon: Search },
        ];

  const isAdminRequestsPage =
    pathname === "/dashboard/admin/requests" ||
    pathname === "/dashboard/admin/donation-requests";
  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  const handleSignOut = async () => {
    setSignOutError(null);
    try {
      await signOut();
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : "Unable to sign out.");
    }
  };

  const isCollapsed = sidebarCollapsed && !drawerOpen;

  const renderNavigation = () => (
    <>
      <nav aria-label="Dashboard navigation" className="flex-1 space-y-1 px-3 py-5">
        {navigation.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setDrawerOpen(false)}
              aria-current={active ? "page" : undefined}
              className={`group flex min-h-11 items-center gap-3 rounded-xl text-sm font-medium transition-colors ${
                  isCollapsed ? "justify-center px-2" : "px-3.5"
                } ${
                active
                  ? isAdminRequestsPage
                    ? "bg-[#E11D3F] text-white"
                    : "bg-[#E54855]/[0.09] text-[#C43643]"
                  : isAdminRequestsPage
                    ? "text-slate-300 hover:bg-white/10 hover:text-white"
                    : "text-slate-600 hover:bg-slate-50 hover:text-[#172B43]"
              }`}
            >
              <Icon className={`size-[18px] shrink-0 ${isAdminRequestsPage ? active ? "text-white" : "text-slate-400 group-hover:text-white" : active ? "text-[#E54855]" : "text-slate-400 group-hover:text-[#172B43]"}`} aria-hidden="true" />
              <span className={isCollapsed ? "sr-only" : undefined}>{label}</span>
            </Link>
          );
        })}
      </nav>
      <div className={`border-t p-3 ${isAdminRequestsPage ? "border-white/10" : "border-slate-100"}`}>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className={`flex min-h-11 w-full items-center gap-3 rounded-xl text-sm font-medium transition-colors ${isAdminRequestsPage ? "text-slate-300 hover:bg-white/10 hover:text-white" : "text-slate-600 hover:bg-red-50 hover:text-red-700"} ${isCollapsed ? "justify-center px-2" : "px-3.5"}`}
        >
          <LogOut className={`size-[18px] ${isAdminRequestsPage ? "text-slate-400" : "text-slate-400"}`} aria-hidden="true" />
          <span className={isCollapsed ? "sr-only" : undefined}>Log out</span>
        </button>
        {signOutError && <p className="mt-2 px-3 text-xs text-red-700" role="alert">{signOutError}</p>}
      </div>
    </>
  );

  const avatarInitial = user?.name?.trim().charAt(0).toUpperCase() || user?.email.charAt(0).toUpperCase() || "D";

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#172B43]">
      <aside className={`fixed inset-y-0 left-0 z-30 hidden flex-col border-r transition-[width] duration-200 lg:flex ${isAdminRequestsPage ? "border-white/10 bg-[#111C3C]" : "border-slate-200/80 bg-white"} ${sidebarCollapsed ? "w-[80px]" : "w-[256px]"}`}>
        <Link href="/dashboard" className={`flex h-[76px] items-center gap-3 border-b ${isAdminRequestsPage ? "border-white/10" : "border-slate-100"} ${sidebarCollapsed ? "justify-center px-3" : "px-6"}`}>
          <span className="flex size-10 items-center justify-center rounded-xl bg-[#E54855] text-white shadow-sm">
            <Droplet className="size-[21px] fill-white" aria-hidden="true" />
          </span>
          {!sidebarCollapsed && <span className={`text-[19px] font-extrabold tracking-[-0.04em] ${isAdminRequestsPage ? "text-white" : "text-[#172B43]"}`}>Life<span className="text-[#E54855]">Drop</span></span>}
        </Link>
        {renderNavigation()}
        <div className={`border-t py-4 ${isAdminRequestsPage ? "border-white/10" : "border-slate-100"} ${sidebarCollapsed ? "px-2 text-center" : "px-6"}`}>
          {!sidebarCollapsed && <p className="text-[11px] font-medium text-slate-400">LifeDrop · Care that connects</p>}
        </div>
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-[#172B43]/40"
            aria-label="Close dashboard navigation"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className={`relative flex h-full w-[min(84vw,300px)] flex-col border-r shadow-xl ${isAdminRequestsPage ? "border-white/10 bg-[#111C3C]" : "border-slate-200 bg-white"}`}>
            <div className={`flex h-[76px] items-center justify-between border-b px-5 ${isAdminRequestsPage ? "border-white/10" : "border-slate-100"}`}>
              <Link href="/dashboard" className="flex items-center gap-3" onClick={() => setDrawerOpen(false)}>
                <span className="flex size-10 items-center justify-center rounded-xl bg-[#E54855] text-white">
                  <Droplet className="size-[21px] fill-white" aria-hidden="true" />
                </span>
                <span className={`text-[19px] font-extrabold tracking-[-0.04em] ${isAdminRequestsPage ? "text-white" : "text-[#172B43]"}`}>Life<span className="text-[#E54855]">Drop</span></span>
              </Link>
              <button type="button" onClick={() => setDrawerOpen(false)} className={`rounded-lg p-2 ${isAdminRequestsPage ? "text-slate-300 hover:bg-white/10" : "text-slate-500 hover:bg-slate-100"}`} aria-label="Close navigation">
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            {renderNavigation()}
          </aside>
        </div>
      )}

      <div className={`min-h-screen transition-[padding] duration-200 ${sidebarCollapsed ? "lg:pl-[80px]" : "lg:pl-[256px]"}`}>
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-md sm:px-7 lg:px-9">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open dashboard navigation"
              aria-expanded={drawerOpen}
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
            {user?.role === "admin" && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
                className="hidden size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#172B43] lg:inline-flex"
                aria-label={sidebarCollapsed ? "Expand dashboard sidebar" : "Collapse dashboard sidebar"}
                title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                {sidebarCollapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
              </button>
            )}
            <div className="min-w-0">
              <p className="hidden text-xs font-medium text-slate-400 sm:block">Dashboard <span className="px-1.5">/</span> {title}</p>
              <h1 className="truncate text-base font-bold text-[#172B43] sm:mt-1 sm:text-lg">{title}</h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <button
              type="button"
              className="relative inline-flex size-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-50 hover:text-[#172B43]"
              aria-label="Notifications"
              title="You are all caught up"
            >
              <Bell className="size-[19px]" aria-hidden="true" />
            </button>
            <span className="hidden h-8 w-px bg-slate-200 sm:block" aria-hidden="true" />
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((open) => !open)}
                className="flex items-center gap-2.5 rounded-xl p-1.5 text-left hover:bg-slate-50"
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
              >
                <span
                  className="flex size-9 items-center justify-center overflow-hidden rounded-full bg-[#172B43] text-sm font-semibold text-white"
                  aria-hidden="true"
                  style={user?.avatarUrl ? { backgroundImage: `url("${user.avatarUrl}")`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
                >{user?.avatarUrl ? "" : avatarInitial}</span>
                <span className="hidden max-w-36 sm:block">
                  <span className="block truncate text-sm font-semibold text-[#172B43]">{user?.name || "Account"}</span>
                  <span className="block text-xs capitalize text-slate-500">{user?.role || "Donor"}</span>
                </span>
                <ChevronDown className="hidden size-4 text-slate-400 sm:block" aria-hidden="true" />
              </button>
              {profileMenuOpen && (
                <div role="menu" className="absolute right-0 top-full z-30 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  <Link href="/dashboard/profile" role="menuitem" onClick={() => setProfileMenuOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                    <UserRound className="size-4 text-slate-400" aria-hidden="true" />
                    My profile
                  </Link>
                  <button type="button" role="menuitem" onClick={() => void handleSignOut()} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-red-700 hover:bg-red-50">
                    <LogOut className="size-4" aria-hidden="true" />
                    Log out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9 lg:py-9">
          {children}
        </main>
        {showFooter && (
          <footer className="border-t border-slate-200/80 bg-white px-4 py-5 text-center text-sm text-slate-500 sm:px-7 lg:px-9">
            <p>2026 Blood Donation Application. All rights reserved.</p>
          </footer>
        )}
      </div>
    </div>
  );
}
