
import type { Metadata } from "next";
import {
  Geist_Mono,
  Bricolage_Grotesque,
  Parkinsans,
} from "next/font/google";
import Navbar from "@/components/layout/navbar";
import "./globals.css";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});

const parkinsans = Parkinsans({
  variable: "--font-parkinsans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "LifeDrop | Every Drop Gives Hope",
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistMono.variable} ${bricolage.variable} ${parkinsans.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Navbar />
        <main className="flex flex-1 flex-col">{children}</main>
      </body>
    </html>
  );
}