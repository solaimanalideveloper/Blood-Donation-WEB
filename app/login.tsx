"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { z } from "zod";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AvatarUploadField } from "@/components/profile/avatar-upload-field";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "react-toastify";
import { ArrowLeft, Droplet, Eye, EyeOff, HeartPulse, LockKeyhole, Mail, ShieldCheck } from "lucide-react";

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
  const [showPassword, setShowPassword] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarUploading, setAvatarUploading] = useState(false);

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) router.replace("/dashboard");
  }, [isAuthenticated, isAuthLoading, router]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (avatarUploading) return;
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
    let avatarUpdateWarning: string | null = null;
    try {
      await api.post("/auth/sign-in", parsed.data);
      if (avatarUrl) {
        try {
          await api.patch("/users/me", { avatarUrl });
        } catch (avatarError) {
          avatarUpdateWarning = avatarError instanceof Error
            ? avatarError.message
            : "The image could not be saved.";
        }
      }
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
      if (avatarUpdateWarning) {
        toast.warning(`Signed in, but the profile image was not saved: ${avatarUpdateWarning}`);
      }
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
      setLoginError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#fffaf8]">
      <div className="grid min-h-screen lg:grid-cols-[1.08fr_0.92fr]">
        <section className="relative hidden overflow-hidden bg-crimson-700 px-12 py-10 lg:flex lg:flex-col lg:justify-between xl:px-16">
          <div className="absolute -left-24 top-24 size-72 rounded-full border-[44px] border-white/5" aria-hidden="true" />
          <div className="absolute -bottom-32 -right-28 size-96 rounded-full bg-white/5" aria-hidden="true" />

          <Link href="/" className="relative z-10 flex w-fit items-center gap-3 text-white">
            <span className="flex size-11 items-center justify-center rounded-xl bg-white text-crimson-700 shadow-lg">
              <Droplet className="size-6 fill-current" aria-hidden="true" />
            </span>
            <span className="text-lg font-extrabold tracking-tight">Blood Donation</span>
          </Link>

          <div className="relative z-10 max-w-xl py-12">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white/95">
              <HeartPulse className="size-4" aria-hidden="true" />
              Every donation matters
            </span>
            <h1 className="mt-7 text-5xl font-extrabold leading-[1.08] tracking-tight text-white xl:text-6xl">
              Your next sign in could help save a life.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-8 text-white/80">
              Connect with verified requests, donors and hospitals through one secure platform.
            </p>
          </div>

          <div className="relative z-10 grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <ShieldCheck className="size-5 text-white" aria-hidden="true" />
              <p className="mt-3 text-sm font-bold text-white">Secure account</p>
              <p className="mt-1 text-xs text-white/70">Protected role-based access</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <HeartPulse className="size-5 text-white" aria-hidden="true" />
              <p className="mt-3 text-sm font-bold text-white">Community impact</p>
              <p className="mt-1 text-xs text-white/70">Coordinate urgent requests</p>
            </div>
          </div>
        </section>

        <section className="flex min-h-screen items-center justify-center px-5 py-8 sm:px-8 lg:px-12">
          <div className="w-full max-w-md">
            <Link
              href="/"
              className="mb-10 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-crimson-700 lg:hidden"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to home
            </Link>

            <div className="mb-8 lg:hidden">
              <span className="flex size-12 items-center justify-center rounded-xl bg-crimson-700 text-white shadow-lg">
                <Droplet className="size-6 fill-current" aria-hidden="true" />
              </span>
            </div>

            <AvatarUploadField
              id="login-avatar"
              value={avatarUrl}
              onChange={setAvatarUrl}
              onUploadingChange={setAvatarUploading}
            />

            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-crimson-700">Welcome back</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">Sign in to your account</h2>
              <p className="mt-3 text-sm leading-6 text-slate-500">Enter your credentials to continue to your dashboard.</p>
            </div>

            {(loginError ?? sessionError) && (
              <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3" role="alert">
                <p className="text-sm font-medium text-red-700">{loginError ?? sessionError}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-bold text-slate-700">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    className="h-12 rounded-xl border-slate-200 bg-white pl-11 pr-4 text-base shadow-sm focus-visible:border-crimson-500 focus-visible:ring-crimson-500/20"
                    required
                    autoComplete="email"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="mb-2 block text-sm font-bold text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    className="h-12 rounded-xl border-slate-200 bg-white pl-11 pr-12 text-base shadow-sm focus-visible:border-crimson-500 focus-visible:ring-crimson-500/20"
                    required
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="absolute right-3.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson-500/30"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? (
                      <EyeOff className="size-5" aria-hidden="true" />
                    ) : (
                      <Eye className="size-5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isSubmitting || avatarUploading}
                className="h-12 w-full rounded-xl bg-crimson-700 text-base font-bold text-white shadow-lg shadow-crimson-700/15 hover:bg-crimson-800"
              >
                {avatarUploading ? "Uploading image..." : isSubmitting ? "Signing in..." : "Sign in"}
              </Button>
            </form>

            <p className="mt-7 text-center text-sm text-slate-500">
              Don&apos;t have an account?{" "}
              <Link href="/register" className="font-bold text-crimson-700 hover:text-crimson-800">
                Create account
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}