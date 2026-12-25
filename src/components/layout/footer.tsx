"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "@/lib/auth-client";

import {
  Droplets,
  HeartHandshake,
  ArrowUpRight,
  LayoutDashboard,
} from "lucide-react";

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "Donation Requests", href: "/donation-requests" },
  { label: "Search Donors", href: "/search-donors" },
  { label: "Contact Us", href: "/#contact" },
];

const guestLinks = [
  { label: "Become a Donor", href: "/register" },
  { label: "Login", href: "/login" },
];

const authenticatedLinks = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "My Profile", href: "/dashboard/profile" },
  { label: "Funding", href: "/funding" },
];

export default function Footer() {
  const { data: session, isPending } = useSession();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const isReady = isMounted && !isPending;

  const isAuthenticated =
    isReady && Boolean(session?.session && session?.user);

  const communityLinks = !isReady
    ? []
    : isAuthenticated
      ? authenticatedLinks
      : guestLinks;

  return (
    <footer className="border-t border-slate-700 bg-[#1F2937] text-white">
      <div className="lifedrop-container">
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 py-12 md:gap-x-10 lg:grid-cols-4 lg:gap-12 lg:py-18">
          {/* Brand */}
          <div className="col-span-2">
            <Link
              href="/"
              aria-label="LifeDrop homepage"
              className="inline-flex items-center gap-3"
            >
              <span className="flex size-11 items-center justify-center rounded-[5px] bg-[#B91C1C]">
                <Droplets className="size-6 text-white" />
              </span>

              <span className="flex flex-col">
                <span className="font-heading text-2xl font-bold tracking-tight">
                  Life
                  <span className="text-[#F87171]">
                    Drop
                  </span>
                </span>

                <span className="font-heading text-[10px] font-semibold tracking-[1px] text-slate-300">
                  EVERY DROP GIVES HOPE
                </span>
              </span>
            </Link>

            <p className="mt-6 max-w-sm font-sans text-sm leading-7 text-slate-300">
              A community built on kindness, compassion, and hope.
              LifeDrop helps connect blood donors with people who
              need them most.
            </p>

            <div className="mt-6 min-h-11">
              {isReady && (
                <Link
                  href={isAuthenticated ? "/dashboard" : "/register"}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[5px] border border-[#DC2626] bg-[#B91C1C] px-5 font-sans text-sm font-bold text-white transition-colors hover:bg-[#991B1B]"
                >
                  {isAuthenticated ? (
                    <LayoutDashboard className="size-4" />
                  ) : (
                    <HeartHandshake className="size-4" />
                  )}

                  {isAuthenticated
                    ? "Go to Dashboard"
                    : "Join as Donor"}

                  <ArrowUpRight className="size-4" />
                </Link>
              )}
            </div>
          </div>

          {/* Quick Links */}
          <div className="min-w-0">
            <h2 className="font-heading text-base font-bold sm:text-lg">
              Quick Links
            </h2>

            <nav
              aria-label="Footer quick links"
              className="mt-5 flex flex-col items-start gap-4"
            >
              {quickLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="font-heading text-xs font-medium leading-6 text-slate-300 transition-colors hover:text-[#FCA5A5] sm:text-sm"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Community Links */}
          <div className="min-w-0">
            <h2 className="font-heading text-base font-bold sm:text-lg">
              Get Involved
            </h2>

            <nav
              aria-label="Footer community links"
              className="mt-5 flex min-h-24 flex-col items-start gap-4"
            >
              {communityLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="font-heading text-xs font-medium leading-6 text-slate-300 transition-colors hover:text-[#FCA5A5] sm:text-sm"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="flex flex-col gap-3 border-t border-slate-600/60 py-6 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
          <p className="font-sans text-xs text-slate-400">
            &copy; 2026 LifeDrop. All rights reserved.
          </p>

          <p className="font-sans text-xs font-medium text-slate-400">
            Made with care for a better tomorrow.
          </p>
        </div>
      </div>
    </footer>
  );
}