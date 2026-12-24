"use client";

import { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimateOnScroll } from "@/components/ui/animate-on-scroll";
import { SectionTitle } from "@/components/ui/section-title";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "react-toastify";

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const commonDistricts = ["Dhaka", "Chittagong", "Sylhet", "Rajshahi", "Khulna", "Barisal", "Rangpur", "Mymensingh"];
const commonUpazilas = ["Savar", "Cox's Bazar", "Gazipur", "Pabna", "Sreemangal"];

interface DonorProfile {
  id: string;
  email: string;
  name: string | null;
  role: string;
  status: string;
  bloodGroup?: string;
  district?: string;
  upazila?: string;
  availability?: boolean;
  eligibility?: boolean;
  avatarUrl?: string;
}

export function DonorProfilePage() {
  const { isAuthenticated, user, role, signOut } = useAuth();
  const router = useRouter();

  // Check if user is a donor
  if (!isAuthenticated || role !== "donor") {
    router.replace("/login");
    return null;
  }

  const [profile, setProfile] = useState<DonorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  // Fetch profile on mount
  useEffect(() => {
    async function fetchProfile() {
      setLoading(true);
      setError(null);

      try {
        const res = await fetch("/api/v1/user/me", {
          credentials: "include",
          headers: { "Accept": "application/json" },
        });

        if (!res.ok) {
          const errTxt = await res.text();
          throw new Error(errTxt || "Failed to load profile");
        }

        const result = await res.json();
        setProfile(result.data || {});
        setLoading(false);
      } catch (err: any) {
        setError(err.message || "An unexpected error occurred");
        toast.error("Could not load your profile.");
        setLoading(false);
      }
    }

    fetchProfile();
  }, [isAuthenticated, role]);

  // Handle profile update
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      const formData = new FormData(e.target as HTMLFormElement);
      const updates: Record<string, any> = {};

      // Only allow donor-editable fields
      if (formData.get("name")) updates.name = formData.get("name") as string;
      if (formData.get("bloodGroup")) updates.bloodGroup = formData.get("bloodGroup") as string;
      if (formData.get("district")) updates.district = formData.get("district") as string;
      if (formData.get("upazila")) updates.upazila = formData.get("upazila") as string;
      if (formData.get("availability") !== null) updates.availability = formData.get("availability") === "on";
      if (formData.get("eligibility") !== null) updates.eligibility = formData.get("eligibility") === "on";

      const res = await fetch("/api/v1/user/me", {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updates),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || "Profile update failed");
      }

      const result = await res.json();
      setProfile(result.data || profile);
      setEditing(false);
      toast.success("Profile updated.");
    } catch (err: any) {
      const message = err.message || "Profile update failed. Please try again.";
      setError(message);
      toast.error(message);
    }
  };

  if (loading) {
    return <div className="min-h-screen p-8">Loading profile...</div>;
  }

  if (error && !profile) {
    return (
      <div className="min-h-screen bg-crimson-50 rounded-xl p-6 border border-border/50">
        <p className="text-crimson-600 text-sm">
          <svg className="w-5 h-5 mr-2 inline-block align-middle" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="15" y1="9" x2="9" y2="15"></line>
            <line x1="9" y1="9" x2="15" y2="15"></line>
          </svg>
          Error: {error}
        </p>
        <a href="/dashboard" className="text-crimson-600 hover:text-crimson-500 transition-colors">
          Back to Dashboard
        </a>
      </div>
    );
  }

  if (!profile) {
    return <div className="min-h-screen p-8">Profile not available</div>;
  }

  // Determine status text and color
  const availabilityText = profile.availability ? "Available" : "Not Available";
  const availabilityClass = profile.availability ? "text-crimson-600" : "text-slate-500";

  // Edit mode HTML
  const renderEditMode = () => {
    return (
      <form onSubmit={handleUpdate} className="space-y-4 mt-4">
        <input type="hidden" name="email" value={profile.email} defaultChecked />
        <input type="hidden" name="role" value="donor" defaultChecked />

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
          <Input
            id="name"
            value={profile.name || ""}
            onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            className="block w-full"
            placeholder="Full name"
          />
          {error && <p className="mt-1 text-sm text-crimson-600">{error}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Blood Group</label>
          <select
            name="bloodGroup"
            className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
            defaultValue={profile.bloodGroup || "A+"}
          >
            <option value="">Select blood group</option>
            {bloodGroups.map((bg) => (
              <option key={bg} value={bg}>
                {bg}
              </option>
            ))}
          </select>
          {error && <p className="mt-1 text-sm text-crimson-600">{error}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">District</label>
          <select
            name="district"
            className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
            defaultValue={profile.district || ""}
          >
            <option value="">Select district</option>
            {commonDistricts.map((dist) => (
              <option key={dist} value={dist}>
                {dist}
              </option>
            ))}
          </select>
          {error && <p className="mt-1 text-sm text-crimson-600">{error}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Upazila</label>
          <select
            name="upazila"
            className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
            defaultValue={profile.upazila || ""}
          >
            <option value="">Select upazila</option>
            {commonUpazilas.map((uz) => (
              <option key={uz} value={uz}>
                {uz}
              </option>
            ))}
          </select>
          {error && <p className="mt-1 text-sm text-crimson-600">{error}</p>}
        </div>

        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 cursor-pointer select-none rounded-lg px-3 py-1.5 bg-crimson-50 text-crimson-600 hover:bg-crimson-100 transition-colors">
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 6L9 17l-5-5"></path>
            </svg>
            Available
            <input
              type="checkbox"
              name="availability"
              defaultChecked={profile.availability}
              className="hidden"
            />
          </label>
          <label
            className="flex items-center gap-2 cursor-pointer select-none rounded-lg px-3 py-1.5 bg-white text-slate-500 hover:bg-crimson-50 hover:text-crimson-600 transition-colors"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="21" r="1"></circle>
              <circle cx="20" cy="21" r="1"></circle>
            </svg>
            Not Available
            <input
              type="checkbox"
              name="availability"
              defaultChecked={!profile.availability}
              className="hidden"
            />
          </label>
        </div>

        <Button
          type="submit"
          className="w-full py-3 px-4 bg-crimson-600 text-white font-medium rounded-md hover:bg-crimson-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson-500 focus-visible:ring-offset-2"
        >
          {editing ? "Save Changes" : "Edit Profile"}
        </Button>
      </form>
    );
  };

  // View mode HTML
  const renderViewMode = () => {
    return (
      <div className="space-y-4">
        <div>
          <p className="text-sm text-slate-500">Name</p>
          <p className="text-xl font-medium crimson-600">{profile.name || "Not provided"}</p>
        </div>
        <div>
          <p className="text-sm text-slate-500">Email</p>
          <p className="text-xl font-bold text-crimson-600">{profile.email}</p>
        </div>
        <div>
          <p className="text-sm text-slate-500">Blood Group</p>
          <p className="text-xl font-medium text-crimson-600">{profile.bloodGroup || "Not specified"}</p>
        </div>
        <div>
          <p className="text-sm text-slate-500">District</p>
          <p className="text-xl font-medium text-crimson-600">{profile.district || "Not specified"}</p>
        </div>
        <div>
          <p className="text-sm text-slate-500">Upazila</p>
          <p className="text-xl font-medium text-crimson-600">{profile.upazila || "Not specified"}</p>
        </div>
        <div>
          <p className="text-sm text-slate-500">Availability</p>
          <p className="text-xl font-medium {availabilityClass}">
            {availabilityText}
          </p>
        </div>
      </div>
    );
  };

  return (
    <section className="py-8 bg-white/90 backdrop-blur-md">
      <AnimateOnScroll>
        <SectionTitle title="My Profile" description="View and edit your profile information" />
      </AnimateOnScroll>

      <div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-crimson-50 rounded-xl border border-border/50 p-8 sm:p-10">
          {/* Profile Picture & Edit Toggle */}
          <div className="text-center mb-6">
            <div className="w-20 h-20 rounded-2xl bg-crimson-100 mx-auto mb-4 flex items-center justify-center">
              <span className="text-3xl font-bold text-crimson-600">
                {profile.name ? profile.name[0] : "D"}
              </span>
            </div>
            {editing ? (
              <div className="flex flex-col items-center gap-2">
                <input
                  type="file"
                  name="avatar"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (e) => {
                        setProfile({ ...profile, avatarUrl: e.target?.result as string });
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                />
                <Button
                  type="button"
                  size="icon"
                  className="p-2 rounded-md hover:bg-crimson-50 transition-colors"
                  onClick={() => setEditing(false)}
                >
                  <svg className="w-5 h-5 text-crimson-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="18" y1="6" x2="6" y2="6"></line>
                    <line x1="18" y1="18" x2="6" y2="18"></line>
                  </svg>
                </Button>
              </div>
            ) : (
              <div>
                <div className="w-20 h-20 rounded-2xl bg-crimson-100 mx-auto mb-4 flex items-center justify-center text-3xl font-bold text-crimson-600">
                  {profile.name ? profile.name[0] : "D"}
                </div>
                <Button
                  type="button"
                  className="mt-2 text-sm text-crimson-600 hover:text-crimson-500 transition-colors"
                  onClick={() => setEditing(true)}
                >
                  Edit Avatar
                </Button>
              </div>
            )}
          </div>

          {/* Profile Form */}
          {editing ? renderEditMode() : renderViewMode()}

          {/* Cancel/Back button */}
          {editing && (
            <div className="mt-4 text-right">
              <Link
                href="/dashboard"
                className="text-sm text-crimson-600 hover:text-crimson-500 transition-colors"
              >
                Cancel
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}