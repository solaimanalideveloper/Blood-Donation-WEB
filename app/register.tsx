"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const commonDistricts = ["Dhaka", "Chittagong", "Sylhet", "Rajshahi", "Khulna", "Barisal", "Rangpur", "Mymensingh"];
const commonUpazilas = ["Savar", "Cox's Bazar", "Gazipur", "Pabna", "Sreemangal"];

const schema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string().min(8, "Confirm password must be at least 8 characters"),
  bloodGroup: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]),
  district: z.string().trim().min(1, "Please select a district"),
  upazila: z.string().trim().min(1, "Please select an upazila"),
});

type FormSchema = z.infer<typeof schema>;

export function RegistrationPage() {
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
  } = useForm<FormSchema>({
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      bloodGroup: "A+",
      district: "",
      upazila: "",
    },
    mode: "onBlur",
  });

  const onSubmit = async (data: FormSchema) => {
    try {
      const avatar = `/placeholder-avatar.png`;

      const response = await fetch("/api/v1/auth/sign-up", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          password: data.password,
          role: "donor",
          avatar: avatar,
          bloodGroup: data.bloodGroup,
          district: data.district,
          upazila: data.upazila,
        }),
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Registration failed");
      }

      const result = await response.json;
      // Redirect to sign-in on successful registration
      router.replace("/sign-in");
    } catch (error: any) {
      alert(error.message || "Something went wrong. Please try again.");
    }
  };

  return (
    <section className="min-h-screen bg-white/90 backdrop-blur-md">
      <div className="max-w-md mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="bg-crimson-50 rounded-xl border border-border/50 p-8 sm:p-10">
          <h2 className="text-2xl font-bold crimson-600 text-center mb-6">
            Register Account
          </h2>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
              <Input
                id="name"
                {...register("name")}
                placeholder="Enter your full name"
                className="block w-full"
                required
              />
              {errors.name && (
                <p className="mt-1 text-sm text-crimson-600">{errors.name.message}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
              <Input
                id="email"
                {...register("email")}
                type="email"
                placeholder="Enter your email"
                className="block w-full"
                required
              />
              {errors.email && (
                <p className="mt-1 text-sm text-crimson-600">{errors.email.message}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <Input
                id="password"
                {...register("password")}
                type="password"
                placeholder="Create a password"
                className="block w-full"
                required
              />
              {errors.password && (
                <p className="mt-1 text-sm text-crimson-600">{errors.password.message}</p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Confirm Password</label>
              <Input
                id="confirmPassword"
                {...register("confirmPassword")}
                type="password"
                placeholder="Confirm your password"
                className="block w-full"
                required
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-sm text-crimson-600">{errors.confirmPassword.message}</p>
              )}
            </div>

            {/* Blood Group */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Blood Group</label>
              <select
                {...register("bloodGroup")}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
                required
              >
                <option value="">Select blood group</option>
                {bloodGroups.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
              {errors.bloodGroup && (
                <p className="mt-1 text-sm text-crimson-600">{errors.bloodGroup.message}</p>
              )}
            </div>

            {/* District */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">District</label>
              <select
                {...register("district")}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
                required
              >
                <option value="">Select district</option>
                {commonDistricts.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
              {errors.district && (
                <p className="mt-1 text-sm text-crimson-600">{errors.district.message}</p>
              )}
            </div>

            {/* Upazila */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Upazila</label>
              <select
                {...register("upazila")}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
                required
              >
                <option value="">Select upazila</option>
                {commonUpazilas.map((uz) => (
                  <option key={uz} value={uz}>
                    {uz}
                  </option>
                ))}
              </select>
              {errors.upazila && (
                <p className="mt-1 text-sm text-crimson-600">{errors.upazila.message}</p>
              )}
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-crimson-600 text-white font-medium rounded-md hover:bg-crimson-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson-500 focus-visible:ring-offset-2"
            >
              {isSubmitting ? "Creating Account..." : "Create Account"}
            </Button>
          </form>

          <p className="mt-6 text-sm text-slate-500 text-center">
            Already have an account? <Link href="/sign-in" className="text-crimson-600 hover:text-crimson-500 transition-colors font-medium">Sign In</Link>
          </p>
        </div>
      </div>
    </section>
  );
}