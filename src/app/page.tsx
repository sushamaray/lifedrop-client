
import Link from "next/link";
import {
  ArrowRight,
  Droplets,
  HeartHandshake,
} from "lucide-react";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <section className="lifedrop-gradient flex flex-1 items-center">
        <div className="lifedrop-container py-20 md:py-28">
          <div className="max-w-3xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-red-200 bg-white px-4 py-2 font-sans text-sm font-semibold text-brand">
              <Droplets className="size-4" />
              Together, We Can Save Lives
            </div>

            <h1 className="font-heading text-4xl font-extrabold leading-tight tracking-tight text-foreground sm:text-5xl md:text-6xl">
              Be Someone&apos;s
              <span className="block text-brand">
                Reason to Live.
              </span>
            </h1>

            <p className="mt-6 max-w-2xl font-sans text-base leading-8 text-muted-foreground sm:text-lg">
              A single act of kindness can make a life-changing
              difference. Join LifeDrop to connect with blood donors,
              support people in need, and become part of a community
              that saves lives.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-7 font-sans text-sm font-bold text-primary-foreground transition-colors hover:bg-brand-dark"
              >
                <HeartHandshake className="size-5" />
                Become a Donor
              </Link>

              <Link
                href="/donation-requests"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-white px-7 font-sans text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
              >
                Explore Requests
                <ArrowRight className="size-4" />
              </Link>
            </div>

            <p className="mt-8 font-sans text-sm font-medium text-muted-foreground">
              Every drop matters. Every donor is a hero.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}