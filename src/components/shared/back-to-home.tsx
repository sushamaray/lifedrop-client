"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface BackToHomeProps {
  className?: string;
  onClick?: () => void;
}

export default function BackToHome({
  className = "",
  onClick,
}: BackToHomeProps) {
  return (
    <Link
      href="/"
      onClick={onClick}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-[5px] border border-[#EADAD7] bg-white px-4 font-sans text-sm font-semibold text-[#1F2937] transition-colors hover:border-[#D8A5A0] hover:bg-[#FFF0EE] hover:text-[#B91C1C] ${className}`}
    >
      <ArrowLeft className="size-4 shrink-0" />
      Back to Home
    </Link>
  );
}
