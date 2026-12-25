
"use client";

import { AvatarPicker } from "@/components/shared/avatar-picker";
import { uploadAvatar } from "@/lib/avatar-upload";

import {
  DistrictSelect,
  UpazilaSelect,
} from "@/components/shared/location-select";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";

import {
  ArrowRight,
  CheckCircle2,
  Droplets,
  Eye,
  EyeOff,
  HeartHandshake,
  LockKeyhole,
  Mail,
  MapPin,
  UserRound,
} from "lucide-react";

const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

interface RegistrationForm {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  bloodGroup: string;
  district: string;
  upazila: string;
}

interface AuthErrorResponse {
  message?: string;
  code?: string;
}

const initialForm: RegistrationForm = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
  bloodGroup: "",
  district: "",
  upazila: "",
};

const inputClassName =
  "h-12 w-full rounded-[6px] border border-[#EADAD7] bg-white px-4 font-sans text-sm text-[#1F2937] outline-none transition-colors placeholder:text-[#94A3B8] focus:border-[#B91C1C] focus:ring-2 focus:ring-[#B91C1C]/10";

const labelClassName =
  "mb-2 block font-sans text-sm font-semibold text-[#1F2937]";

export default function RegisterPage() {
  const [form, setForm] = useState<RegistrationForm>(
    initialForm
  );

  const [avatarFile, setAvatarFile] =
    useState<File | null>(null);

  const [isUploadingAvatar, setIsUploadingAvatar] =
    useState(false);

  const submitLock = useRef(false);

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  function updateField(
    field: keyof RegistrationForm,
    value: string
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
      ...(field === "district"
        ? { upazila: "" }
        : {}),
    }));

    if (error) {
      setError("");
    }
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (isSubmitting || submitLock.current) {
      return;
    }

    setError("");

    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    const district = form.district.trim();
    const upazila = form.upazila.trim();

    if (
      !name ||
      !email ||
      !form.password ||
      !form.confirmPassword ||
      !form.bloodGroup ||
      !district ||
      !upazila
    ) {
      setError("Please fill in all required fields.");
      return;
    }

    if (form.password.length < 8) {
      setError(
        "Password must contain at least 8 characters."
      );
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!avatarFile) {
      setError("Please select a profile photo.");
      return;
    }

    submitLock.current = true;
    setIsSubmitting(true);

    try {
      setIsUploadingAvatar(true);

      const image = await uploadAvatar(avatarFile);

      setIsUploadingAvatar(false);

      const authUrl = (
        process.env.NEXT_PUBLIC_AUTH_URL ||
        "http://localhost:5000"
      ).replace(/\/$/, "");

      // Better Auth sign-up endpoint.
      // Role and status are controlled by the backend.
      const response = await fetch(
        `${authUrl}/api/auth/sign-up/email`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            name,
            email,
            password: form.password,
            image,
            bloodGroup: form.bloodGroup,
            district,
            upazila,
          }),
        }
      );

      if (!response.ok) {
        const result: AuthErrorResponse =
          await response.json().catch(() => ({}));

        throw new Error(
          result.message ||
            "Registration failed. Please try again."
        );
      }

      setSuccess(true);
      setForm(initialForm);
      setAvatarFile(null);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Something went wrong. Please try again."
      );
    } finally {
      submitLock.current = false;
      setIsUploadingAvatar(false);
      setIsSubmitting(false);
    }
  }

  if (success) {
    return (
      <section className="flex flex-1 items-center bg-[#FFF7F5] py-20">
        <div className="lifedrop-container">
          <div className="mx-auto max-w-lg rounded-[10px] border border-[#EADAD7] bg-white px-6 py-14 text-center shadow-[0_15px_50px_rgba(31,41,55,0.04)] sm:px-10">
            <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-[#EAF6ED]">
              <CheckCircle2 className="size-9 text-[#288451]" />
            </span>

            <h1 className="mt-7 font-sans text-2xl font-extrabold text-[#1F2937]">
              Registration Successful!
            </h1>

            <p className="mt-4 font-sans text-sm leading-7 text-[#64748B]">
              Welcome to LifeDrop! Your donor account
              has been created successfully.
            </p>

            <Link
              href="/"
              className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-[5px] bg-[#B91C1C] px-7 font-sans text-sm font-bold text-white transition-colors hover:bg-[#991B1B]"
            >
              Back to Homepage
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>
    );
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
                A Small Step.
                <br />
                A Life-Changing
                <br />
                Impact.
              </h2>

              <p className="mt-6 max-w-sm font-sans text-sm leading-8 text-white/85">
                Join LifeDrop and become part of a
                community that connects people willing
                to help with those who need blood.
              </p>
            </div>

            <div className="relative z-10 rounded-[8px] border border-white/20 bg-white/10 p-5">
              <HeartHandshake className="size-8" />

              <p className="mt-4 font-sans text-sm font-semibold leading-7">
                Every donor brings hope to someone
                waiting for help.
              </p>
            </div>
          </div>

          {/* Registration Form */}
          <div className="px-5 py-9 sm:px-9 sm:py-12 lg:px-11">
            <div className="mb-9">
              <span className="inline-flex rounded-[5px] border border-[#F1CBC7] bg-[#FFF7F5] px-3 py-2 font-sans text-xs font-bold tracking-wide text-[#B91C1C]">
                JOIN LIFEDROP
              </span>

              <h1 className="mt-5 font-sans text-2xl font-extrabold tracking-tight text-[#1F2937] sm:text-3xl">
                Create Your{" "}
                <span className="text-[#B91C1C]">
                  Account.
                </span>
              </h1>

              <p className="mt-3 font-sans text-sm leading-7 text-[#64748B]">
                Sign up as a donor and be part of a
                life-saving community.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-5"
            >
              <AvatarPicker
                name={form.name}
                file={avatarFile}
                onChange={(file) => {
                  setAvatarFile(file);
                  setError("");
                }}
                disabled={isSubmitting}
                required
              />

              {/* Full Name */}
              <div>
                <label
                  htmlFor="register-name"
                  className={labelClassName}
                >
                  Full Name
                </label>

                <div className="relative">
                  <UserRound className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#94A3B8]" />

                  <input
                    id="register-name"
                    type="text"
                    autoComplete="name"
                    required
                    maxLength={100}
                    placeholder="Enter your full name"
                    value={form.name}
                    onChange={(event) =>
                      updateField(
                        "name",
                        event.target.value
                      )
                    }
                    className={`${inputClassName} pl-11`}
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="register-email"
                  className={labelClassName}
                >
                  Email Address
                </label>

                <div className="relative">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#94A3B8]" />

                  <input
                    id="register-email"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="Enter your email"
                    value={form.email}
                    onChange={(event) =>
                      updateField(
                        "email",
                        event.target.value
                      )
                    }
                    className={`${inputClassName} pl-11`}
                  />
                </div>
              </div>

              {/* Password Fields */}
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="register-password"
                    className={labelClassName}
                  >
                    Password
                  </label>

                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#94A3B8]" />

                    <input
                      id="register-password"
                      type={
                        showPassword
                          ? "text"
                          : "password"
                      }
                      autoComplete="new-password"
                      required
                      minLength={8}
                      placeholder="Min. 8 characters"
                      value={form.password}
                      onChange={(event) =>
                        updateField(
                          "password",
                          event.target.value
                        )
                      }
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

                <div>
                  <label
                    htmlFor="register-confirm-password"
                    className={labelClassName}
                  >
                    Confirm Password
                  </label>

                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#94A3B8]" />

                    <input
                      id="register-confirm-password"
                      type={
                        showConfirmPassword
                          ? "text"
                          : "password"
                      }
                      autoComplete="new-password"
                      required
                      minLength={8}
                      placeholder="Repeat password"
                      value={form.confirmPassword}
                      onChange={(event) =>
                        updateField(
                          "confirmPassword",
                          event.target.value
                        )
                      }
                      className={`${inputClassName} pl-11 pr-11`}
                    />

                    <button
                      type="button"
                      aria-label={
                        showConfirmPassword
                          ? "Hide password"
                          : "Show password"
                      }
                      onClick={() =>
                        setShowConfirmPassword(
                          !showConfirmPassword
                        )
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#B91C1C]"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Blood Group */}
              <div>
                <label
                  htmlFor="register-blood-group"
                  className={labelClassName}
                >
                  Blood Group
                </label>

                <select
                  id="register-blood-group"
                  required
                  value={form.bloodGroup}
                  onChange={(event) =>
                    updateField(
                      "bloodGroup",
                      event.target.value
                    )
                  }
                  className={inputClassName}
                >
                  <option value="">
                    Select your blood group
                  </option>

                  {BLOOD_GROUPS.map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </select>
              </div>

              {/* District & Upazila */}
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="register-district"
                    className={labelClassName}
                  >
                    District
                  </label>

                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#94A3B8]" />

                    <DistrictSelect
                      id="register-district"
                      value={form.district}
                      onChange={(value) => updateField("district", value)}
                      required
                      disabled={isSubmitting}
                      className={`${inputClassName} pl-11`}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="register-upazila"
                    className={labelClassName}
                  >
                    Upazila
                  </label>

                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#94A3B8]" />

                    <UpazilaSelect
                      id="register-upazila"
                      value={form.upazila}
                      onChange={(value) => updateField("upazila", value)}
                      district={form.district}
                      required
                      disabled={isSubmitting}
                      className={`${inputClassName} pl-11`}
                    />
                  </div>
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
                {isUploadingAvatar
                  ? "Uploading Photo..."
                  : isSubmitting
                    ? "Creating Account..."
                    : "Create Account"}

                {!isSubmitting && (
                  <ArrowRight className="size-4" />
                )}
              </button>

              <p className="text-center font-sans text-sm text-[#64748B]">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-bold text-[#B91C1C] hover:underline"
                >
                  Sign In
                </Link>
              </p>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}