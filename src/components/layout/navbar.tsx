
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Droplets,
  HeartHandshake,
  Menu,
  X,
} from "lucide-react";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Donation Requests", href: "/donation-requests" },
  { label: "Search Donors", href: "/search-donors" },
  { label: "Funding", href: "/funding" },
];

const navLinkStyles =
  "inline-flex h-10 items-center justify-center whitespace-nowrap rounded-[5px] border border-[#EADAD7] bg-white px-4 font-heading text-[13px] font-medium text-[#1F2937] transition-colors hover:border-[#D8A5A0] hover:bg-[#FFF1EF] hover:text-[#B91C1C]";

const buttonStyles =
  "inline-flex h-10 items-center justify-center whitespace-nowrap rounded-[5px] border border-[#EADAD7] bg-white px-4 font-sans text-[13px] font-semibold text-[#1F2937] transition-colors hover:border-[#D8A5A0] hover:bg-[#FFF1EF]";

const primaryButtonStyles =
  "inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-[5px] border border-[#B91C1C] bg-[#B91C1C] px-4 font-sans text-[13px] font-bold text-white transition-colors hover:bg-[#991B1B]";

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const closeMenu = () => setIsMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#EADAD7] bg-white/95 font-heading backdrop-blur-md">
      <nav
        aria-label="Main navigation"
        className="lifedrop-container flex min-h-20 items-center justify-between gap-4"
      >
        {/* Brand */}
        <Link
          href="/"
          onClick={closeMenu}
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
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={navLinkStyles}
            >
              {item.label}
            </Link>
          ))}
        </div>

        {/* Desktop Authentication Buttons */}
        <div className="hidden items-center gap-2 lg:flex">
          <Link href="/login" className={buttonStyles}>
            Login
          </Link>

          <Link href="/register" className={primaryButtonStyles}>
            <HeartHandshake className="size-4" />
            Join as Donor
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setIsMenuOpen((previous) => !previous)}
          className="inline-flex size-10 items-center justify-center rounded-[5px] border border-[#EADAD7] bg-white font-sans text-[#1F2937] transition-colors hover:bg-[#FFF1EF] lg:hidden"
        >
          {isMenuOpen ? (
            <X className="size-5" />
          ) : (
            <Menu className="size-5" />
          )}
        </button>
      </nav>

      {/* Mobile Navigation */}
      {isMenuOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-[#EADAD7] bg-white lg:hidden"
        >
          <div className="lifedrop-container flex flex-col gap-2 py-4">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeMenu}
                className="flex min-h-11 items-center rounded-[5px] border border-[#EADAD7] bg-white px-4 font-heading text-sm font-medium text-[#1F2937] transition-colors hover:bg-[#FFF1EF] hover:text-[#B91C1C]"
              >
                {item.label}
              </Link>
            ))}

            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[#EADAD7] pt-4">
              <Link
                href="/login"
                onClick={closeMenu}
                className="inline-flex min-h-11 items-center justify-center rounded-[5px] border border-[#EADAD7] bg-white px-3 font-sans text-sm font-semibold text-[#1F2937]"
              >
                Login
              </Link>

              <Link
                href="/register"
                onClick={closeMenu}
                className="inline-flex min-h-11 items-center justify-center rounded-[5px] border border-[#B91C1C] bg-[#B91C1C] px-3 text-center font-sans text-sm font-bold text-white hover:bg-[#991B1B]"
              >
                Join as Donor
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}