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
import { toast } from "react-toastify";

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
    <section className="min-h-screen bg-white/90 px-4 py-8 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="mx-auto max-w-md">
        <div className="rounded-xl border border-border/50 bg-crimson-50 p-8 sm:p-10">
          <h1 className="mb-6 text-center text-2xl font-bold text-crimson-700">
            Create a donor account
          </h1>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <div>
              <label htmlFor="name" className="mb-1 block text-sm font-medium text-slate-700">
                Full name
              </label>
              <Input
                id="name"
                autoComplete="name"
                {...register("name")}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "name-error" : undefined}
              />
              {errors.name && <p id="name-error" className="mt-1 text-sm text-crimson-700">{errors.name.message}</p>}
            </div>

            <div>
              <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">
                Email address
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                {...register("email")}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "email-error" : undefined}
              />
              {errors.email && <p id="email-error" className="mt-1 text-sm text-crimson-700">{errors.email.message}</p>}
            </div>

            <div>
              <label htmlFor="role" className="mb-1 block text-sm font-medium text-slate-700">
                Account type
              </label>
              <select
                id="role"
                {...register("role")}
                aria-invalid={Boolean(errors.role)}
                aria-describedby={errors.role ? "role-error" : undefined}
                className="block w-full rounded-md border border-border bg-white px-3 py-2"
              >
                <option value="donor">Donor</option>
                <option value="recipient">Recipient</option>
                <option value="hospital">Hospital</option>
              </select>
              {errors.role && <p id="role-error" className="mt-1 text-sm text-crimson-700">{errors.role.message}</p>}
            </div>

            <div>
              <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700">
                Password
              </label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                {...register("password")}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? "password-error" : undefined}
              />
              {errors.password && <p id="password-error" className="mt-1 text-sm text-crimson-700">{errors.password.message}</p>}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="mb-1 block text-sm font-medium text-slate-700">
                Confirm password
              </label>
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                {...register("confirmPassword")}
                aria-invalid={Boolean(errors.confirmPassword)}
                aria-describedby={errors.confirmPassword ? "confirm-password-error" : undefined}
              />
              {errors.confirmPassword && (
                <p id="confirm-password-error" className="mt-1 text-sm text-crimson-700">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-crimson-600 text-white hover:bg-crimson-500"
            >
              {isSubmitting ? "Creating account..." : "Create account"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-crimson-700 hover:text-crimson-500">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
