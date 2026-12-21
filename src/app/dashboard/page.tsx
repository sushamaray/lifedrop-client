
"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useSession } from "@/lib/auth-client";

import {
  ArrowRight,
  Droplets,
  LayoutDashboard,
  LoaderCircle,
  ShieldCheck,
  UserRound,
} from "lucide-react";

type UserRole = "donor" | "volunteer" | "admin";

function getDashboardTitle(role: UserRole): string {
  switch (role) {
    case "admin":
      return "Admin Dashboard";

    case "volunteer":
      return "Volunteer Dashboard";

    default:
      return "Donor Dashboard";
  }
}

export default function DashboardPage() {
  const router = useRouter();

  const {
    data: session,
    isPending,
  } = useSession();

  const user = session?.user;

  const role =
    user?.role === "admin" ||
    user?.role === "volunteer"
      ? user.role
      : "donor";

  const accountStatus = user?.status;

  useEffect(() => {
    if (!isPending && !session?.session) {
      router.replace("/login");
    }
  }, [isPending, session, router]);

  // Wait for Better Auth session verification.
  if (isPending) {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5]">
        <div className="flex flex-col items-center gap-4">
          <LoaderCircle className="size-9 animate-spin text-[#B91C1C]" />

          <p className="font-sans text-sm text-[#64748B]">
            Verifying your account...
          </p>
        </div>
      </main>
    );
  }

  // Do not show dashboard content without a session.
  if (!session?.session || !user) {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5]">
        <div className="text-center">
          <p className="font-sans text-sm text-[#64748B]">
            Redirecting to login...
          </p>
        </div>
      </main>
    );
  }

  // Blocked accounts cannot use the dashboard.
  if (accountStatus === "blocked") {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5] px-4">
        <div className="w-full max-w-md rounded-[10px] border border-[#EADAD7] bg-white p-8 text-center">
          <ShieldCheck className="mx-auto size-11 text-[#B91C1C]" />

          <h1 className="mt-5 font-sans text-xl font-extrabold text-[#1F2937]">
            Account Restricted
          </h1>

          <p className="mt-3 font-sans text-sm leading-7 text-[#64748B]">
            Your account is currently blocked.
            Please contact an administrator for assistance.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-1 bg-[#FFF7F5] py-14 md:py-20">
      <div className="lifedrop-container">
        {/* Dashboard Heading */}
        <div className="mb-10">
          <span className="inline-flex items-center gap-2 rounded-[5px] border border-[#F1CBC7] bg-white px-4 py-2 font-sans text-xs font-bold tracking-wide text-[#B91C1C]">
            <LayoutDashboard className="size-4" />
            MY WORKSPACE
          </span>

          <h1 className="mt-5 font-sans text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl">
            {getDashboardTitle(role as UserRole)}
          </h1>

          <p className="mt-4 font-sans text-sm leading-7 text-[#64748B] sm:text-base">
            Welcome back,{" "}
            <span className="font-semibold text-[#1F2937]">
              {user.name}
            </span>
            . Manage your LifeDrop activities from here.
          </p>
        </div>

        {/* Account Summary */}
        <div className="grid gap-5 lg:grid-cols-3">
          <article className="rounded-[9px] border border-[#EADAD7] bg-white p-6 shadow-[0_8px_30px_rgba(31,41,55,0.03)]">
            <div className="flex size-11 items-center justify-center rounded-[6px] bg-[#FFF0EE]">
              <UserRound className="size-5 text-[#B91C1C]" />
            </div>

            <h2 className="mt-5 font-sans text-lg font-bold text-[#1F2937]">
              My Profile
            </h2>

            <p className="mt-2 font-sans text-sm leading-7 text-[#64748B]">
              View your account information and
              personal details.
            </p>

            <div className="mt-5 space-y-2 border-t border-[#F0E5E2] pt-4">
              <p className="break-words font-sans text-sm text-[#64748B]">
                <span className="font-semibold text-[#1F2937]">
                  Email:
                </span>{" "}
                {user.email}
              </p>

              <p className="font-sans text-sm text-[#64748B]">
                <span className="font-semibold text-[#1F2937]">
                  Role:
                </span>{" "}
                <span className="capitalize">
                  {role}
                </span>
              </p>
            </div>
          </article>

          <article className="rounded-[9px] border border-[#EADAD7] bg-white p-6 shadow-[0_8px_30px_rgba(31,41,55,0.03)]">
            <div className="flex size-11 items-center justify-center rounded-[6px] bg-[#FFF0EE]">
              <Droplets className="size-5 text-[#B91C1C]" />
            </div>

            <h2 className="mt-5 font-sans text-lg font-bold text-[#1F2937]">
              Donation Requests
            </h2>

            <p className="mt-2 font-sans text-sm leading-7 text-[#64748B]">
              Explore blood donation requests
              from people who need support.
            </p>

            <Link
              href="/donation-requests"
              className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-[5px] bg-[#B91C1C] px-5 font-sans text-sm font-semibold text-white transition-colors hover:bg-[#991B1B]"
            >
              Browse Requests
              <ArrowRight className="size-4" />
            </Link>
          </article>

          <article className="rounded-[9px] border border-[#EADAD7] bg-white p-6 shadow-[0_8px_30px_rgba(31,41,55,0.03)]">
            <div className="flex size-11 items-center justify-center rounded-[6px] bg-[#FFF0EE]">
              <ShieldCheck className="size-5 text-[#B91C1C]" />
            </div>

            <h2 className="mt-5 font-sans text-lg font-bold text-[#1F2937]">
              Account Status
            </h2>

            <p className="mt-2 font-sans text-sm leading-7 text-[#64748B]">
              Your current account permissions
              and membership status.
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              <span className="rounded-[5px] border border-[#D4E9DD] bg-[#EFF8F2] px-3 py-2 font-sans text-xs font-bold capitalize text-[#237347]">
                {accountStatus || "active"}
              </span>

              <span className="rounded-[5px] border border-[#F1CBC7] bg-[#FFF7F5] px-3 py-2 font-sans text-xs font-bold capitalize text-[#B91C1C]">
                {role}
              </span>
            </div>
          </article>
        </div>
      </div>
    </main>
  );
}