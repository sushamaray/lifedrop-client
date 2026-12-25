"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { signOut, useSession } from "@/lib/auth-client";
import { UserAvatar } from "@/components/shared/user-avatar";

import {
  LayoutDashboard,
  UserRound,
  Users,
  ClipboardList,
  PlusCircle,
  Droplets,
  House,
  LogOut,
  Menu,
  X,
  LoaderCircle,
} from "lucide-react";

type UserRole = "donor" | "admin" | "volunteer";

interface DashboardSidebarProps {
  role: UserRole;
  name: string;
  email: string;
}

const commonLinks = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "My Profile",
    href: "/dashboard/profile",
    icon: UserRound,
  },
];

const donorLinks = [
  {
    label: "My Donation Requests",
    href: "/dashboard/my-donation-requests",
    icon: ClipboardList,
  },
  {
    label: "Create Donation Request",
    href: "/dashboard/create-donation-request",
    icon: PlusCircle,
  },
];

const managementLinks = [
  {
    label: "All Donation Requests",
    href: "/dashboard/all-blood-donation-request",
    icon: ClipboardList,
  },
];

const adminLinks = [
  {
    label: "All Users",
    href: "/dashboard/all-users",
    icon: Users,
  },
];

export default function DashboardSidebar({
  role,
  name,
  email,
}: DashboardSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const { data: session } = useSession();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const links =
    role === "donor"
      ? [...commonLinks, ...donorLinks]
      : role === "admin"
        ? [...commonLinks, ...adminLinks, ...managementLinks]
        : [...commonLinks, ...managementLinks];

  function isActive(href: string) {
    if (href === "/dashboard") {
      return pathname === href;
    }

    if (
      ((role === "donor" &&
        href === "/dashboard/my-donation-requests") ||
        (role === "admin" &&
          href === "/dashboard/all-blood-donation-request")) &&
      pathname.startsWith("/dashboard/edit-donation-request/")
    ) {
      return true;
    }

    return (
      pathname === href ||
      pathname.startsWith(`${href}/`)
    );
  }

  async function handleLogout() {
    if (isSigningOut) return;

    setIsSigningOut(true);
    setLogoutError("");

    try {
      const result = await signOut();

      if (result.error) {
        setLogoutError(
          result.error.message || "Unable to sign out."
        );
        return;
      }

      setMobileOpen(false);
      router.replace("/login");
      router.refresh();
    } catch {
      setLogoutError("Unable to sign out. Please try again.");
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <>
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#EADAD7] bg-white px-4 lg:hidden">
        <Link
          href="/"
          className="flex items-center gap-2 text-xl font-extrabold text-[#B91C1C]"
        >
          <Droplets className="size-7" />
          LifeDrop
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={
            mobileOpen ? "Close sidebar" : "Open sidebar"
          }
          aria-expanded={mobileOpen}
          aria-controls="dashboard-sidebar"
          className="flex size-10 items-center justify-center rounded-[5px] border border-[#EADAD7] text-[#1F2937]"
        >
          {mobileOpen ? (
            <X className="size-5" />
          ) : (
            <Menu className="size-5" />
          )}
        </button>
      </header>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close sidebar overlay"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        id="dashboard-sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-[280px] shrink-0 flex-col overflow-y-auto border-r border-[#EADAD7] bg-white transition-transform duration-300 lg:sticky lg:top-0 lg:visible lg:translate-x-0 ${
          mobileOpen
            ? "visible translate-x-0"
            : "invisible -translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between border-b border-[#EADAD7] px-6 py-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-2xl font-extrabold text-[#B91C1C]"
          >
            <Droplets className="size-8" />
            LifeDrop
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
            className="text-[#64748B] lg:hidden"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* User Information */}
        <div className="border-b border-[#EADAD7] px-5 py-6">
          <div className="flex items-center gap-3">
            <UserAvatar
              name={name}
              image={session?.user?.image}
              className="size-11 border border-[#F1CBC7] text-sm font-extrabold"
            />

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#1F2937]">
                {name}
              </p>

              <p className="truncate text-xs text-[#64748B]">
                {email}
              </p>
            </div>
          </div>

          <span className="mt-4 inline-flex rounded-[5px] border border-[#F1CBC7] bg-[#FFF7F5] px-3 py-1.5 text-xs font-bold capitalize text-[#B91C1C]">
            {role} Panel
          </span>
        </div>

        {/* Role-based Navigation */}
        <nav
          aria-label="Dashboard navigation"
          className="flex-1 px-4 py-6"
        >
          <p className="mb-4 px-3 text-[11px] font-bold tracking-wider text-[#94A3B8]">
            WORKSPACE
          </p>

          <div className="space-y-2">
            {links.map((link) => {
              const Icon = link.icon;
              const active = isActive(link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-12 items-center gap-3 rounded-[6px] px-3 py-3 text-sm font-semibold transition-colors ${
                    active
                      ? "bg-[#FFF0EE] text-[#B91C1C]"
                      : "text-[#64748B] hover:bg-[#FFF7F5] hover:text-[#B91C1C]"
                  }`}
                >
                  <Icon className="size-5 shrink-0" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Bottom Navigation */}
        <div className="space-y-2 border-t border-[#EADAD7] p-4">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="flex min-h-12 items-center gap-3 rounded-[6px] px-3 py-3 text-sm font-semibold text-[#64748B] transition-colors hover:bg-[#FFF7F5] hover:text-[#B91C1C]"
          >
            <House className="size-5" />
            Back to Home
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isSigningOut}
            className="flex min-h-12 w-full items-center gap-3 rounded-[6px] px-3 text-left text-sm font-semibold text-[#B91C1C] transition-colors hover:bg-[#FFF0EE] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSigningOut ? (
              <LoaderCircle className="size-5 animate-spin" />
            ) : (
              <LogOut className="size-5" />
            )}

            {isSigningOut ? "Signing out..." : "Sign Out"}
          </button>

          {logoutError && (
            <p role="alert" className="px-3 text-xs text-[#B91C1C]">
              {logoutError}
            </p>
          )}
        </div>
      </aside>
    </>
  );
}