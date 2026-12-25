
import Link from "next/link";
import { Suspense } from "react";
import HomeAnimation from "@/components/home/home-animation";
import HowItWorks from "@/components/home/how-it-works";
import ContactUs from "@/components/home/contact-us";
import DonationRequestsPreview from "@/components/home/donation-requests-preview";

import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Droplet,
  Droplets,
  Heart,
  HeartHandshake,
  HeartPulse,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

const benefits = [
  {
    icon: Users,
    label: "Connect with donors",
  },
  {
    icon: MapPin,
    label: "Find local support",
  },
  {
    icon: ShieldCheck,
    label: "Make a difference",
  },
];

function DonationRequestsLoading() {
  return (
    <section
      aria-label="Loading donation requests"
      className="bg-[#FFF7F5] py-20 md:py-28"
    >
      <div className="lifedrop-container">
        <div className="h-7 w-40 animate-pulse rounded-[5px] bg-[#F1CBC7]" />

        <div className="mt-6 h-10 max-w-md animate-pulse rounded-[5px] bg-[#F1CBC7]" />

        <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-80 animate-pulse rounded-[8px] border border-[#EADAD7] bg-white"
            />
          ))}
        </div>

        <p className="mt-5 font-sans text-sm text-[#64748B]">
          Loading donation requests...
        </p>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="lifedrop-home flex flex-1 flex-col">
      <HomeAnimation />
      {/* Hero Section */}
      <section className="relative isolate overflow-hidden bg-[#FFF7F5]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-32 size-96 rounded-full bg-[#F9DEDA]/60 blur-3xl"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-36 left-1/3 size-80 rounded-full bg-[#FCE9E6]/70 blur-3xl"
        />

        <div className="lifedrop-container relative z-10">
          <div className="grid min-h-[650px] items-center gap-14 py-16 lg:grid-cols-2 lg:gap-12 lg:py-24">
            {/* Left Content */}
            <div
              className="max-w-2xl"
              data-aos="fade-up"
              data-aos-duration="700"
              data-aos-offset="0"
            >
              <div className="mb-7 inline-flex items-center gap-2 rounded-[5px] border border-[#F1CBC7] bg-white/90 px-4 py-2.5 font-sans text-xs font-bold tracking-wide text-[#B91C1C] sm:text-sm">
                <Droplets className="size-4" />
                EVERY DROP GIVES HOPE
              </div>

              <h1 className="font-sans text-[clamp(2.7rem,5vw,4.7rem)] font-extrabold leading-[1.13] tracking-[-0.045em] text-[#1F2937]">
                Be Someone&apos;s
                <span className="mt-2 block text-[#B91C1C]">
                  Reason to Live.
                </span>
              </h1>

              <h2 className="mt-5 font-sans text-xl font-bold text-[#1F2937] sm:text-2xl lg:text-3xl">
                <span className="underline decoration-[#B91C1C] decoration-2 underline-offset-8">
                  Share Blood, Save Life
                </span>
              </h2>

              <p className="mt-7 max-w-xl font-sans text-base leading-8 text-[#606875] sm:text-lg">
                A small act of kindness can mean everything to someone
                in need. Connect with blood donors, support your
                community, and be part of a life-saving journey.
              </p>

              {/* CTA Buttons */}
              <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Link
                  href="/register"
                  className="inline-flex min-h-13 items-center justify-center gap-2.5 rounded-[6px] border border-[#B91C1C] bg-[#B91C1C] px-7 font-sans text-sm font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#991B1B] hover:shadow-md"
                >
                  <HeartHandshake className="size-5" />
                  Become a Donor
                  <ArrowUpRight className="size-4" />
                </Link>

                <Link
                  href="/search-donors"
                  className="inline-flex min-h-13 items-center justify-center gap-2.5 rounded-[6px] border border-[#EADAD7] bg-white px-7 font-sans text-sm font-semibold text-[#1F2937] transition-all hover:-translate-y-0.5 hover:border-[#D8A5A0] hover:bg-[#FFF0EE]"
                >
                  <Users className="size-5 text-[#B91C1C]" />
                  Search Donors
                  <ArrowRight className="size-4" />
                </Link>

                <Link
                  href="/donation-requests"
                  className="inline-flex min-h-13 items-center justify-center gap-2.5 rounded-[6px] border border-[#EADAD7] bg-white px-7 font-sans text-sm font-semibold text-[#1F2937] transition-all hover:-translate-y-0.5 hover:border-[#D8A5A0] hover:bg-[#FFF0EE]"
                >
                  Explore Requests
                  <ArrowRight className="size-4" />
                </Link>
              </div>

              {/* Benefits */}
              <div className="mt-11 flex flex-wrap gap-x-6 gap-y-4 border-t border-[#EADAD7] pt-7">
                {benefits.map((benefit) => {
                  const Icon = benefit.icon;

                  return (
                    <div
                      key={benefit.label}
                      className="flex items-center gap-2 font-sans text-xs font-semibold text-[#64748B] sm:text-sm"
                    >
                      <Icon className="size-4 shrink-0 text-[#B91C1C]" />
                      <span>{benefit.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Visual */}
            <div
              className="relative mx-auto w-full max-w-[520px] lg:ml-auto"
              data-aos="fade"
              data-aos-duration="900"
              data-aos-delay="150"
              data-aos-offset="0"
            >
              <div className="relative flex aspect-square items-center justify-center">
                {/* Background Circles */}
                <div
                  aria-hidden="true"
                  className="absolute inset-[8%] rounded-full border border-[#F0C9C5] bg-[#FBE8E5]/70"
                />

                <div
                  aria-hidden="true"
                  className="absolute inset-[16%] rounded-full border border-dashed border-[#E7B5AF]"
                />

                <div
                  aria-hidden="true"
                  className="absolute inset-[24%] rounded-full bg-white/80 shadow-[0_20px_80px_rgba(185,28,28,0.09)]"
                />

                {/* Decorative Icons */}
                <Droplet
                  aria-hidden="true"
                  className="absolute left-[14%] top-[22%] size-7 -rotate-12 fill-[#F5BBB4] text-[#F5BBB4]"
                />

                <Droplet
                  aria-hidden="true"
                  className="absolute bottom-[19%] right-[15%] size-5 rotate-12 fill-[#E9A7A0] text-[#E9A7A0]"
                />

                <Heart
                  aria-hidden="true"
                  className="absolute right-[17%] top-[18%] size-6 fill-[#F5BBB4] text-[#F5BBB4]"
                />

                {/* Main Heart Visual */}
                <div className="relative z-10 flex size-[45%] items-center justify-center rounded-full bg-[#B91C1C] shadow-[0_24px_65px_rgba(185,28,28,0.3)]">
                  <HeartPulse
                    aria-hidden="true"
                    className="size-[56%] text-white"
                    strokeWidth={1.35}
                  />
                </div>

                {/* Community Card */}
                <div className="absolute left-0 top-[9%] z-20 flex max-w-[190px] items-center gap-3 rounded-[8px] border border-[#F0DFDC] bg-white p-3 shadow-[0_12px_35px_rgba(31,41,55,0.08)] sm:p-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-[6px] bg-[#FFF0EE]">
                    <Users className="size-5 text-[#B91C1C]" />
                  </span>

                  <span className="flex flex-col gap-1">
                    <span className="font-sans text-xs font-bold text-[#1F2937]">
                      A Caring Community
                    </span>

                    <span className="font-sans text-xs text-[#64748B]">
                      Here for each other
                    </span>
                  </span>
                </div>

                {/* Blood Group Card */}
                <div className="absolute right-0 top-[35%] z-20 flex items-center gap-3 rounded-[8px] border border-[#F0DFDC] bg-white px-3 py-3 shadow-[0_12px_35px_rgba(31,41,55,0.08)] sm:px-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-[6px] bg-[#FFF0EE]">
                    <Droplet className="size-6 fill-[#B91C1C] text-[#B91C1C]" />
                  </span>

                  <span className="flex flex-col gap-0.5">
                    <span className="font-sans text-xs font-bold text-[#1F2937]">
                      Every Blood Type
                    </span>

                    <span className="font-sans text-xs text-[#64748B]">
                      Every donor matters
                    </span>
                  </span>
                </div>

                {/* Hope Card */}
                <div className="absolute bottom-[9%] left-[5%] z-20 flex items-center gap-3 rounded-[8px] border border-[#F0DFDC] bg-white px-4 py-3 shadow-[0_12px_35px_rgba(31,41,55,0.08)]">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-[6px] bg-[#EAF6ED]">
                    <CheckCircle2 className="size-5 text-[#288451]" />
                  </span>

                  <span className="flex flex-col gap-0.5">
                    <span className="font-sans text-xs font-bold text-[#1F2937]">
                      Share Hope
                    </span>

                    <span className="font-sans text-xs text-[#64748B]">
                      One act at a time
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Introductory Strip */}
      <section className="border-y border-[#EADAD7] bg-white">
        <div className="lifedrop-container grid gap-6 py-9 md:grid-cols-3 md:gap-8">
          <div className="flex items-start gap-3" data-aos="fade-up" data-aos-duration="600" data-aos-delay="0">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-[6px] bg-[#FFF0EE]">
              <HeartHandshake className="size-5 text-[#B91C1C]" />
            </span>

            <div>
              <h2 className="font-sans text-sm font-bold text-[#1F2937]">
                Become a Donor
              </h2>

              <p className="mt-1 font-sans text-xs leading-6 text-[#64748B]">
                Join a community that cares.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3" data-aos="fade-up" data-aos-duration="600" data-aos-delay="100">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-[6px] bg-[#FFF0EE]">
              <Sparkles className="size-5 text-[#B91C1C]" />
            </span>

            <div>
              <h2 className="font-sans text-sm font-bold text-[#1F2937]">
                Make a Difference
              </h2>

              <p className="mt-1 font-sans text-xs leading-6 text-[#64748B]">
                Your kindness can offer someone hope.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3" data-aos="fade-up" data-aos-duration="600" data-aos-delay="200">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-[6px] bg-[#FFF0EE]">
              <Heart className="size-5 text-[#B91C1C]" />
            </span>

            <div>
              <h2 className="font-sans text-sm font-bold text-[#1F2937]">
                Save Lives Together
              </h2>

              <p className="mt-1 font-sans text-xs leading-6 text-[#64748B]">
                Together, we can give someone another chance at life.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How LifeDrop Works */}
      <div data-aos="fade-up">
        <HowItWorks />
      </div>

      {/* Latest Pending Donation Requests */}
      <div data-aos="fade-up">
        <Suspense fallback={<DonationRequestsLoading />}>
          <DonationRequestsPreview />
        </Suspense>
      </div>

      {/* Contact Us */}
      <div data-aos="fade-up">
        <ContactUs />
      </div>
    </div>
  );
}
