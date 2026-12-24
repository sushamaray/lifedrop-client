"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import ChatWidget from "@/components/chat/chat-widget";

interface SiteShellProps {
  children: ReactNode;
}

export default function SiteShell({
  children,
}: SiteShellProps) {
  const pathname = usePathname();

  const isDashboardRoute =
    pathname === "/dashboard" ||
    pathname?.startsWith("/dashboard/");

  if (isDashboardRoute) {
    return (
      <div className="flex min-h-screen flex-1 flex-col">
        {children}
      </div>
    );
  }

  return (
    <>
      <Navbar />

      <div className="flex flex-1 flex-col">
        {children}
      </div>

      <Footer />

      <ChatWidget />
    </>
  );
}