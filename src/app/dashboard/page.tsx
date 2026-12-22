
"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useSession } from "@/lib/auth-client";

import {
  ArrowRight,
  ClipboardList,
  Droplets,
  LayoutDashboard,
  LoaderCircle,
  PlusCircle,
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

const cardStyles =
  "flex flex-col rounded-[9px] border border-[#EADAD7] bg-white p-6 shadow-[0_8px_30px_rgba(31,41,55,0.03)]";

const iconBoxStyles =
  "flex size-11 items-center justify-center rounded-[6px] bg-[#FFF0EE]";

const cardTitleStyles =
  "mt-5 text-lg font-bold text-[#1F2937]";

const cardDescriptionStyles =
  "mt-2 text-sm leading-7 text-[#64748B]";

const primaryLinkStyles =
  "mt-6 inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-[5px] bg-[#B91C1C] px-5 text-sm font-bold text-white transition-colors hover:bg-[#991B1B]";

export default function DashboardPage() {
  const router = useRouter();

  const {
    data: session,
    isPending,
  } = useSession();

  const user = session?.user;

  const role: UserRole =
    user?.role === "admin"
      ? "admin"
      : user?.role === "volunteer"
        ? "volunteer"
        : "donor";

  const accountStatus = user?.status;

  const isAuthenticated = Boolean(
    session?.session && user
  );

  useEffect(() => {
    if (!isPending && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isPending, isAuthenticated, router]);

  if (isPending) {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5]">
        <div className="flex flex-col items-center gap-4">
          <LoaderCircle className="size-9 animate-spin text-[#B91C1C]" />

          <p className="text-sm text-[#64748B]">
            Verifying your account...
          </p>
        </div>
      </main>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5]">
        <p className="text-sm text-[#64748B]">
          Redirecting to login...
        </p>
      </main>
    );
  }

  if (accountStatus === "blocked") {
    return (
      <main className="flex min-h-[65vh] flex-1 items-center justify-center bg-[#FFF7F5] px-4">
        <div className="w-full max-w-md rounded-[10px] border border-[#EADAD7] bg-white p-8 text-center">
          <ShieldCheck className="mx-auto size-11 text-[#B91C1C]" />

          <h1 className="mt-5 text-xl font-extrabold text-[#1F2937]">
            Account Restricted
          </h1>

          <p className="mt-3 text-sm leading-7 text-[#64748B]">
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
        {/* Dashboard Header */}
        <div className="mb-10">
          <span className="inline-flex items-center gap-2 rounded-[5px] border border-[#F1CBC7] bg-white px-4 py-2 text-xs font-bold tracking-wide text-[#B91C1C]">
            <LayoutDashboard className="size-4" />
            MY WORKSPACE
          </span>

          <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl">
            {getDashboardTitle(role)}
          </h1>

          <p className="mt-4 text-sm leading-7 text-[#64748B] sm:text-base">
            Welcome back,{" "}
            <span className="font-semibold text-[#1F2937]">
              {user.name}
            </span>
            . Manage your LifeDrop activities from here.
          </p>
        </div>

        {/* Donor Quick Actions */}
        {role === "donor" && (
          <section
            aria-labelledby="donor-actions-title"
            className="mb-10"
          >
            <div className="mb-5">
              <h2
                id="donor-actions-title"
                className="text-xl font-extrabold text-[#1F2937]"
              >
                Quick Actions
              </h2>

              <p className="mt-2 text-sm text-[#64748B]">
                Manage your blood donation requests
                in one place.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {/* My Requests */}
              <article className={cardStyles}>
                <div className={iconBoxStyles}>
                  <ClipboardList className="size-5 text-[#B91C1C]" />
                </div>

                <h3 className={cardTitleStyles}>
                  My Donation Requests
                </h3>

                <p className={`${cardDescriptionStyles} flex-1`}>
                  View your submitted blood donation
                  requests, check their details and
                  track their current status.
                </p>

                <Link
                  href="/dashboard/my-donation-requests"
                  className={primaryLinkStyles}
                >
                  View My Requests
                  <ArrowRight className="size-4" />
                </Link>
              </article>

              {/* Create Request */}
              <article className={cardStyles}>
                <div className={iconBoxStyles}>
                  <PlusCircle className="size-5 text-[#B91C1C]" />
                </div>

                <h3 className={cardTitleStyles}>
                  Create Donation Request
                </h3>

                <p className={`${cardDescriptionStyles} flex-1`}>
                  Submit a new blood donation request
                  with recipient, hospital, location
                  and donation schedule information.
                </p>

                <Link
                  href="/dashboard/create-donation-request"
                  className={primaryLinkStyles}
                >
                  Create New Request
                  <ArrowRight className="size-4" />
                </Link>
              </article>
            </div>
          </section>
        )}

        {/* General Dashboard Cards */}
        <section aria-labelledby="account-overview-title">
          <h2
            id="account-overview-title"
            className="mb-5 text-xl font-extrabold text-[#1F2937]"
          >
            Account Overview
          </h2>

          <div className="grid gap-5 lg:grid-cols-3">
            {/* Profile */}
            <article className={cardStyles}>
              <div className={iconBoxStyles}>
                <UserRound className="size-5 text-[#B91C1C]" />
              </div>

              <h3 className={cardTitleStyles}>
                My Profile
              </h3>

              <p className={cardDescriptionStyles}>
                View and update your account information
                and membership details.
              </p>

              <div className="mt-5 space-y-2 border-t border-[#F0E5E2] pt-4">
                <p className="break-words text-sm text-[#64748B]">
                  <span className="font-semibold text-[#1F2937]">
                    Email:
                  </span>{" "}
                  {user.email}
                </p>

                <p className="text-sm text-[#64748B]">
                  <span className="font-semibold text-[#1F2937]">
                    Role:
                  </span>{" "}
                  <span className="capitalize">
                    {role}
                  </span>
                </p>
              </div>

              {/* New Profile Navigation */}
              <Link
                href="/dashboard/profile"
                className={primaryLinkStyles}
              >
                View / Edit Profile
                <ArrowRight className="size-4" />
              </Link>
            </article>

            {/* Browse Requests */}
            <article className={cardStyles}>
              <div className={iconBoxStyles}>
                <Droplets className="size-5 text-[#B91C1C]" />
              </div>

              <h3 className={cardTitleStyles}>
                Donation Requests
              </h3>

              <p className={`${cardDescriptionStyles} flex-1`}>
                Explore public blood donation requests
                from people who need support.
              </p>

              <Link
                href="/donation-requests"
                className={primaryLinkStyles}
              >
                Browse Requests
                <ArrowRight className="size-4" />
              </Link>
            </article>

            {/* Account Status */}
            <article className={cardStyles}>
              <div className={iconBoxStyles}>
                <ShieldCheck className="size-5 text-[#B91C1C]" />
              </div>

              <h3 className={cardTitleStyles}>
                Account Status
              </h3>

              <p className={cardDescriptionStyles}>
                Your current account permissions
                and membership status.
              </p>

              <div className="mt-6 flex flex-wrap gap-2">
                <span className="rounded-[5px] border border-[#D4E9DD] bg-[#EFF8F2] px-3 py-2 text-xs font-bold capitalize text-[#237347]">
                  {accountStatus || "active"}
                </span>

                <span className="rounded-[5px] border border-[#F1CBC7] bg-[#FFF7F5] px-3 py-2 text-xs font-bold capitalize text-[#B91C1C]">
                  {role}
                </span>
              </div>
            </article>
          </div>
        </section>
      </div>
    </main>
  );
}