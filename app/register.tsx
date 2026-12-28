"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AvatarUploadField } from "@/components/profile/avatar-upload-field";
import { toast } from "react-toastify";
import { ArrowLeft, Droplet, Eye, EyeOff, HeartPulse, LockKeyhole, Mail, UserRound } from "lucide-react";

const schema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
    email: z.string().email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8, "Confirm password must be at least 8 characters"),
    role: z.enum(["donor", "recipient", "hospital"]),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type FormValues = z.infer<typeof schema>;

export function RegistrationPage() {
  const router = useRouter();
  const { refresh, isLoading: isAuthLoading, isAuthenticated } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarUploading, setAvatarUploading] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      role: "donor",
    },
    mode: "onBlur",
  });

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) router.replace("/dashboard");
  }, [isAuthenticated, isAuthLoading, router]);

  const onSubmit = async (values: FormValues) => {
    if (avatarUploading) return;
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      parsed.error.issues.forEach((issue) => {
        const field = issue.path[0];
        if (
          field === "name" ||
          field === "email" ||
          field === "password" ||
          field === "confirmPassword" ||
          field === "role"
        ) {
          setError(field, { type: "validate", message: issue.message });
        }
      });
      return;
    }

    try {
      await api.post("/auth/sign-up", {
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
        role: parsed.data.role,
        ...(avatarUrl ? { avatarUrl } : {}),
      });
      const user = await refresh();
      if (!user) {
        throw new Error("Account created, but your session could not be verified. Please sign in.");
      }
      toast.success("Your account has been created.");
      router.replace("/dashboard");
    } catch (error) {
      let message: string;
      if (error instanceof ApiError && error.status === 409) {
        message = "An account with this email already exists.";
      } else if (error instanceof ApiError && error.status === 429) {
        message = "Too many attempts. Please wait a few minutes and try again.";
      } else {
        message = error instanceof Error ? error.message : "Unable to create your account.";
      }
      toast.error(message);
    }
  };

  return (
    <main className="min-h-screen bg-[#fffaf8]">
      <div className="grid min-h-screen lg:grid-cols-[0.92fr_1.08fr]">
        <section className="flex min-h-screen items-center justify-center px-5 py-8 sm:px-8 lg:px-12">
          <div className="w-full max-w-lg">
            <Link href="/" className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-crimson-700">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to home
            </Link>

            <div className="mb-7 lg:hidden">
              <span className="flex size-12 items-center justify-center rounded-xl bg-crimson-700 text-white shadow-lg">
                <Droplet className="size-6 fill-current" aria-hidden="true" />
              </span>
            </div>

            <p className="text-sm font-bold uppercase tracking-[0.18em] text-crimson-700">Join the community</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Create your account
            </h1>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Register to donate blood or request help for someone in need.
            </p>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-7 grid gap-4 sm:grid-cols-2" noValidate>
            <div className="sm:col-span-2">
            <div>
              <label htmlFor="name" className="mb-2 block text-sm font-bold text-slate-700">
                Full name
              </label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <Input id="name" autoComplete="name" {...register("name")} className="h-12 rounded-xl border-slate-200 bg-white pl-11 text-base shadow-sm" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "name-error" : undefined} />
              </div>
              {errors.name && <p id="name-error" className="mt-1 text-sm text-crimson-700">{errors.name.message}</p>}
            </div>
            </div>

            <div className="sm:col-span-2">
              <AvatarUploadField
                id="registration-avatar"
                value={avatarUrl}
                onChange={setAvatarUrl}
                onUploadingChange={setAvatarUploading}
              />
            </div>

            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-bold text-slate-700">
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <Input id="email" type="email" autoComplete="email" {...register("email")} className="h-12 rounded-xl border-slate-200 bg-white pl-11 text-base shadow-sm" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "email-error" : undefined} />
              </div>
              {errors.email && <p id="email-error" className="mt-1 text-sm text-crimson-700">{errors.email.message}</p>}
            </div>

            <div>
              <label htmlFor="role" className="mb-2 block text-sm font-bold text-slate-700">
                Account type
              </label>
              <select
                id="role"
                {...register("role")}
                aria-invalid={Boolean(errors.role)}
                aria-describedby={errors.role ? "role-error" : undefined}
                className="h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm shadow-sm outline-none focus:border-crimson-500 focus:ring-4 focus:ring-crimson-500/10"
              >
                <option value="donor">Donor</option>
                <option value="recipient">Recipient</option>
                <option value="hospital">Hospital</option>
              </select>
              {errors.role && <p id="role-error" className="mt-1 text-sm text-crimson-700">{errors.role.message}</p>}
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-bold text-slate-700">
                Password
              </label>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <Input id="password" type={showPassword ? "text" : "password"} autoComplete="new-password" {...register("password")} className="h-12 rounded-xl border-slate-200 bg-white pl-11 pr-12 text-base shadow-sm" aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? "password-error" : undefined} />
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
              {errors.password && <p id="password-error" className="mt-1 text-sm text-crimson-700">{errors.password.message}</p>}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="mb-2 block text-sm font-bold text-slate-700">
                Confirm password
              </label>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <Input id="confirmPassword" type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" {...register("confirmPassword")} className="h-12 rounded-xl border-slate-200 bg-white pl-11 pr-12 text-base shadow-sm" aria-invalid={Boolean(errors.confirmPassword)} aria-describedby={errors.confirmPassword ? "confirm-password-error" : undefined} />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((visible) => !visible)}
                  className="absolute right-3.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson-500/30"
                  aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                  aria-pressed={showConfirmPassword}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="size-5" aria-hidden="true" />
                  ) : (
                    <Eye className="size-5" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <p id="confirm-password-error" className="mt-1 text-sm text-crimson-700">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={isSubmitting || avatarUploading}
            className="h-12 w-full rounded-xl bg-crimson-700 text-base font-bold text-white shadow-lg shadow-crimson-700/15 hover:bg-crimson-800 sm:col-span-2"
            >
              {avatarUploading ? "Uploading image..." : isSubmitting ? "Creating account..." : "Create account"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-crimson-700 hover:text-crimson-500">
              Sign in
            </Link>
          </p>
          </div>
        </section>

        <section className="relative hidden overflow-hidden bg-crimson-700 px-12 py-10 lg:flex lg:flex-col lg:justify-between xl:px-16">
          <div className="absolute -right-24 top-20 size-72 rounded-full border-[44px] border-white/5" aria-hidden="true" />
          <div className="absolute -bottom-32 -left-28 size-96 rounded-full bg-white/5" aria-hidden="true" />
          <div className="relative z-10 flex justify-end">
          <span className="flex size-12 items-center justify-center rounded-xl bg-white text-crimson-700 shadow-lg">
            <Droplet className="size-6 fill-current" aria-hidden="true" />
          </span>
          </div>
          <div className="relative z-10 max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white/95">
            <HeartPulse className="size-4" aria-hidden="true" />
            One account. More impact.
          </span>
          <h2 className="mt-7 text-5xl font-extrabold leading-[1.08] tracking-tight text-white xl:text-6xl">
            Turn compassion into action.
          </h2>
          <p className="mt-6 text-lg leading-8 text-white/80">
            Find nearby donors, publish urgent needs and coordinate help in a clear, secure workflow.
          </p>
          </div>
          <div className="relative z-10 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur">
          <p className="text-sm font-bold text-white">Be part of the response</p>
          <p className="mt-1 text-sm text-white/70">Donors, recipients and hospitals have role-specific tools.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
