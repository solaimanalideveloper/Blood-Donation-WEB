"use client";

import { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { useRouter } from "next/navigation";
import { AnimateOnScroll } from "../components/ui/animate-on-scroll";
import { SectionTitle } from "../components/ui/section-title";
import { StatsGrid } from "../components/ui/stats-grid";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { cn } from "@/lib/utils";

const USER_ROLES = ["donor", "recipient", "hospital", "admin", "volunteer"];
const USER_STATUSES = ["active", "blocked"];

interface User {
  id: string;
  email: string;
  name: string | null;
  role: string;
  status: string;
  createdAt: Date;
}

export function AdminDashboard() {
  const { isAuthenticated, user, role } = useAuth();
  const router = useRouter();

  if (!isAuthenticated || role !== "admin") {
    router.replace("/login");
    return null;
  }

  const [stats, setStats] = useState([
    { number: "1.9M", label: "Donors This Year" },
    { number: "542K", label: "Donations This Year" },
    { number: "10K", label: "Monthly Requests" },
    { number: "24h", label: "Response Time" },
  ]);

  const [users, setUsers] = useState<User[]>([]);
  const [usersPage, setUsersPage] = useState(1);
  const [usersLimit, setUsersLimit] = useState(10);
  const [usersFilterRole, setUsersFilterRole] = useState("");
  const [usersFilterStatus, setUsersFilterStatus] = useState("");

  useEffect(() => {
    async function fetchUsers() {
      try {
        const url = new URL("/api/v1/user", window.location.origin);
        if (usersFilterRole) url.searchParams.append("role", usersFilterRole);
        if (usersFilterStatus) url.searchParams.append("status", usersFilterStatus);
        url.searchParams.append("page", usersPage.toString());
        url.searchParams.append("limit", usersLimit.toString());

        const res = await fetch(url.toString(), {
          credentials: "include",
          headers: { "Accept": "application/json" },
        });

        if (!res.ok) throw new Error("Failed to load users");
        const result = await res.json();
        setUsers(result.data || []);
        setUsersPage(result.meta?.page || 1);
        setUsersLimit(result.meta?.limit || 10);
      } catch (err) {}
    }
    fetchUsers();
  }, [usersFilterRole, usersFilterStatus, usersPage, usersLimit]);

  const handleBlockUser = async (userId: string, block: boolean) => {
    try {
      await fetch(`/api/v1/user/${userId}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: block ? "blocked" : "active" }),
      });
    } catch (e) {}
  };

  const handleChangeRole = async (userId: string, newRole: string) => {
    try {
      await fetch(`/api/v1/user/${userId}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      });
    } catch (e) {}
  };

  // Determine status class
  const getStatusClass = (status: string) => {
    if (status === "active") return "text-success-600 font-medium";
    return "text-crimson-600 font-medium";
  };

  // Determine role class
  const getRoleClass = (role: string) => {
    if (role === "admin") return "text-crimson-600";
    if (role === "volunteer") return "text-success-600";
    if (role === "hospital") return "text-crimson-500";
    return "text-crimson-400";
  };

  return (
    <section className="py-8 bg-white/90 backdrop-blur-md">
      <AnimateOnScroll>
        <SectionTitle title="Admin Dashboard" description="Administration panel" />
      </AnimateOnScroll>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-crimson-50 rounded-xl border border-border/50 p-6 sm:p-8 mb-8">
          <h2 className="text-2xl font-bold crimson-600 mb-6">Statistics</h2>
          <StatsGrid />
        </div>

        <div className="bg-crimson-50 rounded-xl border border-border/50 p-6 sm:p-8 mb-8">
          <h2 className="text-2xl font-bold crimson-600 mb-4">Users Management</h2>

          <form className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <select
                value={usersFilterRole}
                onChange={(e) => setUsersFilterRole(e.target.value)}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
              >
                <option value="">All roles</option>
                {USER_ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <select
                value={usersFilterStatus}
                onChange={(e) => setUsersFilterStatus(e.target.value)}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
              >
                <option value="">All statuses</option>
                {USER_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </form>

          <div className="overflow-x-auto rounded-xl border border-border/50 mb-6">
            <table className="min-w-full divide divide-border/50">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="p-3 text-left text-font-medium text-slate-700">ID</th>
                  <th className="p-3 text-left text-font-medium text-slate-700">Name</th>
                  <th className="p-3 text-left text-font-medium text-slate-700">Email</th>
                  <th className="p-3 text-left text-font-medium text-slate-700">Role</th>
                  <th className="p-3 text-left text-font-medium text-slate-700">Status</th>
                  <th className="p-3 text-left text-font-medium text-slate-700">Created</th>
                  <th className="p-3 text-left text-font-medium text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-b border-border/50 hover:bg-crimson-50 transition-colors">
                    <td className="p-3 font-medium text-slate-700">{user.id}</td>
                    <td className="p-3">{user.name || "N/A"}</td>
                    <td className="p-3"><span className="font-medium text-crimson-600">{user.email}</span></td>
                    <td className="p-3">
                      <span className={user.role === "admin" ? "text-crimson-600" : user.role === "volunteer" ? "text-success-600" : user.role === "hospital" ? "text-crimson-500" : "text-crimson-400"}>
                        {user.role}
                      </span>
                    </td>
                    <td className="p-3">
                      <span className={getStatusClass(user.status)}>
                        {user.status}
                      </span>
                    </td>
                    <td className="p-3"><span className="text-slate-500 text-sm">{user.createdAt.toLocaleDateString()}</span></td>
                    <td className="p-3">
                      {user.status === "active" && (
                        <>
                          <Button
                            size="icon"
                            className="p-1 rounded-md hover:bg-crimson-50 transition-colors text-crimson-600"
                            aria-label="Block"
                            onClick={() => handleBlockUser(user.id, true)}
                          >
                            <svg className="w-4 h-4 text-crimson-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                              <line x1="18" y1="6" x2="6" y2="18"></line>
                              <line x1="18" y1="6" x2="6" y2="6"></line>
                              <line x1="18" y1="18" x2="6" y2="18"></line>
                            </svg>
                          </Button>
                          <Button
                            size="icon"
                            className="p-1 rounded-md hover:bg-crimson-50 transition-colors text-crimson-600"
                            aria-label="Unblock"
                            onClick={() => handleBlockUser(user.id, false)}
                          >
                            <svg className="w-4 h-4 text-crimson-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                              <line x1="6" y1="6" x2="18" y2="18"></line>
                              <line x1="6" y1="18" x2="18" y2="6"></line>
                              <line x1="18" y1="18" x2="6" y2="6"></line>
                            </svg>
                          </Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {users.length > 0 && (
            <div className="mt-4 flex items-center justify-between">
              <span className="text-sm text-slate-500">
                Showing {((usersPage - 1) * usersLimit) + 1} to {Math.min(usersPage * usersLimit, users.length)} of {users.length} users
              </span>
              <div className="flex gap-2">
                <Button size="default" variant="outline" className="h-8 py-1 text-xs" onClick={() => setUsersPage((prev) => Math.max(1, prev - 1))} disabled={usersPage === 1}>
                  Previous
                </Button>
                <Button size="default" variant="outline" className="h-8 py-1 text-xs" onClick={() => setUsersPage((prev) => prev + 1)} disabled={usersPage >= Math.ceil(users.length / usersLimit)}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}