
import Link from "next/link";
import {
  ArrowRight,
  HeartHandshake,
  Search,
  UserRoundPlus,
} from "lucide-react";

const steps = [
  {
    number: "01",
    title: "Join LifeDrop",
    description:
      "Create your donor profile and become part of a community dedicated to helping people in need.",
    icon: UserRoundPlus,
  },
  {
    number: "02",
    title: "Find a Match",
    description:
      "Explore blood donation requests or search for donors based on blood group and location.",
    icon: Search,
  },
  {
    number: "03",
    title: "Give Hope",
    description:
      "Connect with the right people and take a meaningful step toward helping save a life.",
    icon: HeartHandshake,
  },
];

export default function HowItWorks() {
  return (
    <section
      aria-labelledby="how-it-works-title"
      className="bg-white py-20 md:py-28"
    >
      <div className="lifedrop-container">
        {/* Section Heading */}
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center rounded-[5px] border border-[#F1CBC7] bg-[#FFF7F5] px-4 py-2 font-sans text-xs font-bold tracking-wider text-[#B91C1C]">
            HOW IT WORKS
          </span>

          <h2
            id="how-it-works-title"
            className="mt-5 font-sans text-3xl font-extrabold leading-tight tracking-tight text-[#1F2937] sm:text-4xl"
          >
            Three Simple Steps to
            <span className="block text-[#B91C1C]">
              Make a Difference
            </span>
          </h2>

          <p className="mt-5 font-sans text-sm leading-7 text-[#64748B] sm:text-base">
            Getting involved with LifeDrop is simple.
            Every connection brings us closer to a community
            where no one has to face an urgent need alone.
          </p>
        </div>

        {/* Step Cards */}
        <div className="mt-14 grid gap-5 md:grid-cols-3 md:gap-6">
          {steps.map((step) => {
            const Icon = step.icon;

            return (
              <article
                key={step.number}
                className="group relative flex flex-col rounded-[8px] border border-[#EADAD7] bg-[#FFFDFD] p-7 transition-all duration-300 hover:-translate-y-1 hover:border-[#E8B8B3] hover:shadow-[0_16px_40px_rgba(185,28,28,0.07)]"
              >
                <div className="flex items-start justify-between">
                  <span className="flex size-14 items-center justify-center rounded-[7px] border border-[#F3DEDA] bg-[#FFF0EE] text-[#B91C1C]">
                    <Icon
                      className="size-7"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </span>

                  <span className="font-sans text-4xl font-extrabold tracking-tight text-[#F0DDDA]">
                    {step.number}
                  </span>
                </div>

                <h3 className="mt-7 font-sans text-xl font-bold text-[#1F2937]">
                  {step.title}
                </h3>

                <p className="mt-3 flex-1 font-sans text-sm leading-7 text-[#64748B]">
                  {step.description}
                </p>

                <div
                  aria-hidden="true"
                  className="mt-7 h-1 w-12 rounded-full bg-[#B91C1C] transition-all duration-300 group-hover:w-20"
                />
              </article>
            );
          })}
        </div>

        {/* Section CTA */}
        <div className="mt-12 flex justify-center">
          <Link
            href="/register"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[6px] border border-[#B91C1C] bg-[#B91C1C] px-7 font-sans text-sm font-bold text-white transition-colors hover:bg-[#991B1B]"
          >
            Get Started Today
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}