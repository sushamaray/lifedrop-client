
import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist_Mono, Parkinsans } from "next/font/google";

import SiteShell from "@/components/layout/site-shell";

import "./globals.css";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const parkinsans = Parkinsans({
  variable: "--font-parkinsans",
  subsets: ["latin"],
  display: "swap",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: {
    default: "LifeDrop | Share Blood, Save Life",
    template: "%s | LifeDrop",
  },
  description:
    "LifeDrop connects blood donors with people in need. Find blood donors, explore donation requests, and help save lives.",
  keywords: [
    "LifeDrop",
    "blood donation",
    "blood donor",
    "find blood donors",
    "Bangladesh",
  ],
};

export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${geistMono.variable} ${parkinsans.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center bg-[#FFF7F5]">
              <div className="flex flex-col items-center gap-4">
                <div className="size-9 animate-spin rounded-full border-4 border-[#F3D5D5] border-t-[#B91C1C]" />

                <p className="text-sm text-[#64748B]">
                  Loading LifeDrop...
                </p>
              </div>
            </div>
          }
        >
          <SiteShell>{children}</SiteShell>
        </Suspense>
      </body>
    </html>
  );
}
