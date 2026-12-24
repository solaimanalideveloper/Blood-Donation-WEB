"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { z } from "zod";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const signInSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

type FormValues = z.infer<typeof signInSchema>;

export function LoginPage({
  onSuccess,
}: {
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const [loginError, setLoginError] = useState<string | null>(null);

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoginError(null);
    try {
      // Get form data manually
      const form = event.target as HTMLFormElement;
      const formData = new FormData(form);
      const email = formData.get("email") as string;
      const password = formData.get("password") as string;

      const response = await fetch("/api/v1/auth/sign-in", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          email,
          password,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        setLoginError(errorData.message || "Invalid email or password");
        return;
      }

      // Successful login - redirect to dashboard or home
      router.replace("/dashboard");
      onSuccess?.();
    } catch (error: any) {
      setLoginError("An unexpected error occurred. Please try again.");
    }
  };

  return (
    <section className="min-h-screen bg-white/90 backdrop-blur-md">
      <div className="max-w-md mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="bg-crimson-50 rounded-xl border border-border/50 p-8 sm:p-10 max-w-md">
          <h2 className="text-2xl font-bold crimson-600 text-center mb-6">
            Sign In
          </h2>

          {loginError && (
            <div className="mb-4 p-3 rounded-lg bg-crimson-50 border border-crimson-200">
              <p className="text-crimson-600 text-sm">{loginError}</p>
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
                type="email"
                placeholder="Enter your email"
                className="block w-full"
                required
              />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">
                Password
              </label>
              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
                className="block w-full"
                required
              />
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full py-3 px-4 bg-crimson-600 text-white font-medium rounded-md hover:bg-crimson-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson-500 focus-visible:ring-offset-2"
            >
              Sign In
            </Button>
          </form>

          {loginError && (
            <p className="mt-3 text-sm text-crimson-600 text-center">
              {loginError}
            </p>
          )}

          <p className="mt-6 text-sm text-slate-500 text-center">
            Don't have an account? <Link href="/register" className="text-crimson-600 hover:text-crimson-500 transition-colors font-medium">Register</Link>
          </p>
        </div>
      </div>
    </section>
  );
}