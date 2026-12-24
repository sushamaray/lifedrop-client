"use client";

import { useEffect, useRef, useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { signOut, useSession } from "@/lib/auth-client";

import {
  ChevronDown,
  Droplets,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  UserRound,
  X,
} from "lucide-react";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Donation Requests", href: "/donation-requests" },
  { label: "Search Donors", href: "/search-donors" },
  { label: "Funding", href: "/funding" },
];

const navLinkStyles =
  "inline-flex h-10 items-center justify-center whitespace-nowrap rounded-[5px] border border-[#EADAD7] bg-white px-4 font-sans text-[13px] font-medium text-[#1F2937] transition-colors hover:border-[#D8A5A0] hover:bg-[#FFF7F5] hover:text-[#B91C1C]";

const outlineButtonStyles =
  "inline-flex h-10 items-center justify-center rounded-[5px] border border-[#EADAD7] bg-white px-5 font-sans text-[13px] font-semibold text-[#1F2937] transition-colors hover:border-[#D8A5A0] hover:bg-[#FFF7F5]";

const primaryButtonStyles =
  "inline-flex h-10 items-center justify-center gap-2 rounded-[5px] bg-[#B91C1C] px-5 font-sans text-[13px] font-bold text-white transition-colors hover:bg-[#991B1B]";

const mobileLinkStyles =
  "flex min-h-11 items-center gap-3 rounded-[6px] px-4 font-sans text-sm font-medium text-[#1F2937] transition-colors hover:bg-[#FFF7F5] hover:text-[#B91C1C]";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return "U";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Navbar() {
  const router = useRouter();

  const { data: session, isPending: isSessionPending } = useSession();

  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const isPending = !isMounted || isSessionPending;

  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const [isSigningOut, setIsSigningOut] = useState(false);

  const [logoutError, setLogoutError] = useState("");

  const profileRef = useRef<HTMLDivElement>(null);

  const user = session?.user;

  const isAuthenticated = Boolean(!isPending && session?.session && user);

  const displayName = user?.name || "My Account";

  const initials = getInitials(displayName);

  useEffect(() => {
    if (!isProfileOpen) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      const target = event.target;

      if (
        target instanceof Node &&
        profileRef.current &&
        !profileRef.current.contains(target)
      ) {
        setIsProfileOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsProfileOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);

      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isProfileOpen]);

  function closeMenus() {
    setIsMenuOpen(false);
    setIsProfileOpen(false);
  }

  async function handleLogout() {
    if (isSigningOut) {
      return;
    }

    setIsSigningOut(true);
    setLogoutError("");

    try {
      const result = await signOut();

      if (result.error) {
        setLogoutError(result.error.message || "Unable to sign out.");
        return;
      }

      closeMenus();

      router.push("/");
      router.refresh();
    } catch {
      setLogoutError("Unable to sign out. Please try again.");
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-[#EADAD7] bg-white/95 font-sans backdrop-blur-md">
      <nav
        aria-label="Main navigation"
        className="lifedrop-container flex min-h-20 items-center justify-between gap-4"
      >
        {/* Brand */}
        <Link
          href="/"
          onClick={closeMenus}
          aria-label="LifeDrop homepage"
          className="flex shrink-0 items-center gap-2.5"
        >
          <span className="flex size-10 items-center justify-center rounded-[5px] bg-[#B91C1C] text-white">
            <Droplets className="size-6" strokeWidth={2.2} />
          </span>

          <span className="flex flex-col leading-tight">
            <span className="text-[23px] font-bold tracking-[-0.8px] text-[#1F2937]">
              Life
              <span className="text-[#B91C1C]">Drop</span>
            </span>

            <span className="text-[9px] font-semibold tracking-[1px] text-[#78716C]">
              EVERY DROP GIVES HOPE
            </span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-2 lg:flex">
          {navigation.filter((item) => item.href !== "/funding" || isAuthenticated).map((item) => (
            <Link key={item.href} href={item.href} className={navLinkStyles}>
              {item.label}
            </Link>
          ))}
        </div>

        {/* Desktop Account Area */}
        <div className="hidden items-center lg:flex">
          {isPending ? (
            <div
              aria-label="Loading account"
              className="h-11 w-44 animate-pulse rounded-full bg-[#F7ECE9]"
            />
          ) : isAuthenticated ? (
            <div ref={profileRef} className="relative">
              {/* Profile Trigger */}
              <button
                type="button"
                aria-label="Open account menu"
                aria-haspopup="true"
                aria-expanded={isProfileOpen}
                aria-controls="account-dropdown"
                onClick={() => setIsProfileOpen((previous) => !previous)}
                className="flex h-12 max-w-55 items-center gap-2.5 rounded-full border border-[#EADAD7] bg-white py-1.5 pl-1.5 pr-3 transition-all hover:border-[#E6B4AE] hover:bg-[#FFFBFA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C]"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#FBE8E5] text-xs font-extrabold text-[#B91C1C]">
                  {initials}
                </span>

                <span className="min-w-0 max-w-40 text-left">
                  <span className="block truncate text-xs font-bold text-[#1F2937]">
                    {displayName}
                  </span>
                </span>

                <ChevronDown
                  className={`size-4 shrink-0 text-[#64748B] transition-transform ${
                    isProfileOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {/* Account Dropdown */}
              {isProfileOpen && (
                <div
                  id="account-dropdown"
                  className="absolute right-0 top-[calc(100%+12px)] z-50 w-65 overflow-hidden rounded-[10px] border border-[#EADAD7] bg-white p-2 shadow-[0_20px_55px_rgba(31,41,55,0.13)]"
                >
                  <div className="border-b border-[#F0E5E2] px-3 py-3">
                    <p className="truncate text-sm font-bold text-[#1F2937]">
                      {displayName}
                    </p>

                    <p className="mt-1 truncate text-xs text-[#64748B]">
                      {user?.email}
                    </p>
                  </div>

                  <div className="py-1">
                    <Link
                      href="/dashboard"
                      onClick={closeMenus}
                      className="flex min-h-11 items-center gap-3 rounded-[6px] px-3 text-sm font-medium text-[#1F2937] transition-colors hover:bg-[#FFF7F5]"
                    >
                      <LayoutDashboard className="size-4 text-[#64748B]" />
                      My Dashboard
                    </Link>
                  </div>

                  <div className="border-t border-[#F0E5E2] pt-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={isSigningOut}
                      className="flex min-h-11 w-full items-center gap-3 rounded-[6px] px-3 text-left text-sm font-semibold text-[#B91C1C] transition-colors hover:bg-[#FFF0EE] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <LogOut className="size-4" />

                      {isSigningOut ? "Signing Out..." : "Sign Out"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login" className={outlineButtonStyles}>
                Login
              </Link>

              <Link href="/register" className={primaryButtonStyles}>
                <HeartHandshake className="size-4" />
                Join as Donor
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          aria-label={
            isMenuOpen ? "Close navigation menu" : "Open navigation menu"
          }
          aria-expanded={isMenuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setIsMenuOpen((previous) => !previous)}
          className="inline-flex size-10 items-center justify-center rounded-[6px] border border-[#EADAD7] bg-white text-[#1F2937] transition-colors hover:bg-[#FFF7F5] lg:hidden"
        >
          {isMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </nav>

      {/* Logout Error */}
      {logoutError && (
        <div
          role="alert"
          className="border-t border-[#F1CBC7] bg-[#FFF7F5] px-4 py-3 text-center text-sm text-[#B91C1C]"
        >
          {logoutError}
        </div>
      )}

      {/* Mobile Navigation */}
      {isMenuOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-[#EADAD7] bg-white shadow-sm lg:hidden"
        >
          <div className="lifedrop-container flex flex-col gap-1 py-4">
            {navigation.filter((item) => item.href !== "/funding" || isAuthenticated).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeMenus}
                className={mobileLinkStyles}
              >
                {item.label}
              </Link>
            ))}

            <div className="mt-3 border-t border-[#F0E5E2] pt-4">
              {isPending ? (
                <div className="h-12 animate-pulse rounded-[6px] bg-[#F7ECE9]" />
              ) : isAuthenticated ? (
                <div className="space-y-2">
                  {/* Mobile Account Card */}
                  <div className="mb-4 flex items-center gap-3 rounded-[8px] border border-[#EADAD7] bg-[#FFFBFA] p-3">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#FBE8E5] text-sm font-extrabold text-[#B91C1C]">
                      {initials}
                    </span>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#1F2937]">
                        {displayName}
                      </p>

                      <p className="truncate text-xs text-[#64748B]">
                        {user?.email}
                      </p>
                    </div>
                  </div>

                  <Link
                    href="/dashboard"
                    onClick={closeMenus}
                    className={mobileLinkStyles}
                  >
                    <LayoutDashboard className="size-4 text-[#B91C1C]" />
                    My Dashboard
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={isSigningOut}
                    className="flex min-h-11 w-full items-center gap-3 rounded-[6px] px-4 text-left text-sm font-semibold text-[#B91C1C] transition-colors hover:bg-[#FFF0EE] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <LogOut className="size-4" />

                    {isSigningOut ? "Signing Out..." : "Sign Out"}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/login"
                    onClick={closeMenus}
                    className="inline-flex min-h-11 items-center justify-center rounded-[5px] border border-[#EADAD7] bg-white px-3 text-sm font-semibold text-[#1F2937]"
                  >
                    Login
                  </Link>

                  <Link
                    href="/register"
                    onClick={closeMenus}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[5px] bg-[#B91C1C] px-3 text-sm font-bold text-white"
                  >
                    <HeartHandshake className="size-4" />
                    Join as Donor
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
