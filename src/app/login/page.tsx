
"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { signIn } from "@/lib/auth-client";

import {
  ArrowRight,
  CheckCircle2,
  Droplets,
  Eye,
  EyeOff,
  HeartHandshake,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";

const inputClassName =
  "h-12 w-full rounded-[6px] border border-[#EADAD7] bg-white px-4 font-sans text-sm text-[#1F2937] outline-none transition-colors placeholder:text-[#94A3B8] focus:border-[#B91C1C] focus:ring-2 focus:ring-[#B91C1C]/10";

const labelClassName =
  "mb-2 block font-sans text-sm font-semibold text-[#1F2937]";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    setError("");

    const cleanedEmail = email.trim().toLowerCase();

    if (!cleanedEmail || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await signIn.email({
        email: cleanedEmail,
        password,
      });

      if (result.error) {
        setError(
          result.error.message ||
            "Invalid email or password."
        );
        return;
      }

      // Session is now managed by Better Auth.
      // Role-based dashboard navigation will be added later.
      router.push("/");
      router.refresh();
    } catch {
      setError(
        "Unable to sign in right now. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="flex flex-1 items-center bg-[#FFF7F5] py-14 md:py-20">
      <div className="lifedrop-container">
        <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[12px] border border-[#EADAD7] bg-white shadow-[0_18px_60px_rgba(31,41,55,0.05)] lg:grid-cols-[0.85fr_1.15fr]">
          {/* Left Information Panel */}
          <div className="relative hidden flex-col justify-between overflow-hidden bg-[#B91C1C] p-10 text-white lg:flex">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full border border-white/20"
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-28 -left-24 size-80 rounded-full border border-white/20"
            />

            <div className="relative z-10">
              <div className="flex size-14 items-center justify-center rounded-[8px] bg-white/15">
                <Droplets className="size-8" />
              </div>

              <h2 className="mt-10 font-sans text-3xl font-extrabold leading-tight">
                Welcome Back.
                <br />
                Keep Making
                <br />
                a Difference.
              </h2>

              <p className="mt-6 max-w-sm font-sans text-sm leading-8 text-white/85">
                Sign in to LifeDrop and stay connected
                with a community that believes every
                drop can make a difference.
              </p>
            </div>

            <div className="relative z-10 rounded-[8px] border border-white/20 bg-white/10 p-5">
              <HeartHandshake className="size-8" />

              <p className="mt-4 font-sans text-sm font-semibold leading-7">
                Your kindness can be the reason
                someone finds hope today.
              </p>
            </div>
          </div>

          {/* Login Form */}
          <div className="flex flex-col justify-center px-5 py-12 sm:px-9 sm:py-16 lg:px-11">
            <div className="mb-9">
              <span className="inline-flex rounded-[5px] border border-[#F1CBC7] bg-[#FFF7F5] px-3 py-2 font-sans text-xs font-bold tracking-wide text-[#B91C1C]">
                WELCOME BACK
              </span>

              <h1 className="mt-5 font-sans text-2xl font-extrabold tracking-tight text-[#1F2937] sm:text-3xl">
                Sign In to{" "}
                <span className="text-[#B91C1C]">
                  LifeDrop.
                </span>
              </h1>

              <p className="mt-3 font-sans text-sm leading-7 text-[#64748B]">
                Enter your account details to continue
                your life-saving journey.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-6"
            >
              {/* Email */}
              <div>
                <label
                  htmlFor="login-email"
                  className={labelClassName}
                >
                  Email Address
                </label>

                <div className="relative">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#94A3B8]" />

                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setError("");
                    }}
                    className={`${inputClassName} pl-11`}
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="login-password"
                  className={labelClassName}
                >
                  Password
                </label>

                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#94A3B8]" />

                  <input
                    id="login-password"
                    type={
                      showPassword ? "text" : "password"
                    }
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setError("");
                    }}
                    className={`${inputClassName} pl-11 pr-11`}
                  />

                  <button
                    type="button"
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#B91C1C]"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div
                  role="alert"
                  className="rounded-[6px] border border-[#F1CBC7] bg-[#FFF7F5] px-4 py-3 font-sans text-sm leading-6 text-[#B91C1C]"
                >
                  {error}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[5px] bg-[#B91C1C] px-6 font-sans text-sm font-bold text-white transition-colors hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting
                  ? "Signing In..."
                  : "Sign In"}

                {!isSubmitting && (
                  <ArrowRight className="size-4" />
                )}
              </button>

              <div className="flex items-start gap-2 rounded-[6px] bg-[#FFF7F5] px-4 py-3">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#B91C1C]" />

                <p className="font-sans text-xs leading-6 text-[#64748B]">
                  Your account session is securely
                  managed by Better Auth.
                </p>
              </div>

              <p className="text-center font-sans text-sm text-[#64748B]">
                Don&apos;t have an account?{" "}
                <Link
                  href="/register"
                  className="font-bold text-[#B91C1C] hover:underline"
                >
                  Create Account
                </Link>
              </p>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}