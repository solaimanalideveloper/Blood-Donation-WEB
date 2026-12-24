"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { z } from "zod";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "react-toastify";

const signInSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export function LoginPage({
  onSuccess,
}: {
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const {
    refresh,
    isLoading: isAuthLoading,
    isAuthenticated,
    authError: sessionError,
  } = useAuth();
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) router.replace("/dashboard");
  }, [isAuthenticated, isAuthLoading, router]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoginError(null);
    const formData = new FormData(event.currentTarget);
    const parsed = signInSchema.safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
    });

    if (!parsed.success) {
      setLoginError(parsed.error.issues[0]?.message ?? "Enter a valid email and password.");
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post("/auth/sign-in", parsed.data);
      const user = await refresh();
      if (!user) {
        throw new Error("Signed in, but your session could not be verified. Please try again.");
      }
      const callbackUrl = new URLSearchParams(window.location.search).get("callbackUrl");
      const destination =
        callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//")
          ? callbackUrl
          : "/dashboard";
      toast.success("You're signed in.");
      router.replace(destination);
      onSuccess?.();
    } catch (error) {
      let message: string;
      if (error instanceof ApiError && error.status === 401) {
        message = "Invalid email or password.";
      } else if (error instanceof ApiError && error.status === 429) {
        message = "Too many attempts. Please wait a few minutes and try again.";
      } else {
        message = error instanceof Error ? error.message : "Unable to sign in.";
      }
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="min-h-screen bg-white/90 backdrop-blur-md">
      <div className="max-w-md mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="bg-crimson-50 rounded-xl border border-border/50 p-8 sm:p-10 max-w-md">
          <h2 className="text-2xl font-bold crimson-600 text-center mb-6">
            Sign In
          </h2>

          {(loginError ?? sessionError) && (
            <div className="mb-4 rounded-lg border border-crimson-200 bg-crimson-50 p-3" role="alert">
              <p className="text-sm text-crimson-600">{loginError ?? sessionError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">
                Email Address
              </label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="Enter your email"
                className="block w-full"
                required
                autoComplete="email"
              />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">
                Password
              </label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="Enter your password"
                className="block w-full"
                required
                autoComplete="current-password"
              />
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-crimson-600 text-white font-medium rounded-md hover:bg-crimson-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson-500 focus-visible:ring-offset-2"
            >
              {isSubmitting ? "Signing in..." : "Sign In"}
            </Button>
          </form>

          <p className="mt-6 text-sm text-slate-500 text-center">
            Don't have an account? <Link href="/register" className="text-crimson-600 hover:text-crimson-500 transition-colors font-medium">Register</Link>
          </p>
        </div>
      </div>
    </section>
  );
}