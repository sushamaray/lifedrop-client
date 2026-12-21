
import type { Metadata } from "next";
import { Geist_Mono, Parkinsans } from "next/font/google";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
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
      className={`${geistMono.variable} ${parkinsans.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Navbar />
        <main className="flex flex-1 flex-col">{children}</main>
        <Footer />
      </body>
    </html>
  );
}