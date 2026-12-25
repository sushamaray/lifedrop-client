"use client";

import { useState } from "react";
import { BarChart3 } from "lucide-react";

export interface DonationTrendData {
  today: string;
  points: {
    date: string;
    count: number;
  }[];
}

type Period = "daily" | "weekly" | "monthly";

const periods: Period[] = [
  "daily",
  "weekly",
  "monthly",
];

const formatter = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

export default function DonationTrendChart({
  trend,
}: {
  trend: DonationTrendData;
}) {
  const [period, setPeriod] = useState<Period>("weekly");

  const today = new Date(`${trend.today}T00:00:00Z`);

  const start = new Date(today);

  if (period === "weekly") {
    start.setUTCDate(start.getUTCDate() - 6);
  } else if (period === "monthly") {
    start.setUTCDate(1);
  }

  const counts = new Map(
    trend.points.map((point) => [
      point.date,
      point.count,
    ])
  );

  const bars: {
    label: string;
    count: number;
  }[] = [];

  const cursor = new Date(start);

  while (cursor <= today) {
    const first = new Date(cursor);
    const last = new Date(cursor);

    if (period === "monthly") {
      last.setUTCDate(last.getUTCDate() + 6);

      if (last > today) {
        last.setTime(today.getTime());
      }
    }

    let count = 0;

    while (cursor <= last) {
      const key = cursor.toISOString().slice(0, 10);
      count += counts.get(key) ?? 0;
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    bars.push({
      label:
        period === "daily"
          ? "Today"
          : first.getTime() === last.getTime()
            ? formatter.format(first)
            : `${first.getUTCDate()}-${last.getUTCDate()}`,
      count,
    });
  }

  const total = bars.reduce(
    (sum, bar) => sum + bar.count,
    0
  );

  const maximum = Math.max(
    1,
    ...bars.map((bar) => bar.count)
  );

  return (
    <article className="mt-6 min-w-0 rounded-[9px] border border-[#EADAD7] bg-white p-6 shadow-[0_8px_30px_rgba(31,41,55,0.03)]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-[6px] bg-[#FFF0EE]">
            <BarChart3 className="size-5 text-[#B91C1C]" />
          </div>

          <div>
            <h3 className="text-lg font-extrabold text-[#1F2937]">
              Donation Activity
            </h3>

            <p className="mt-2 text-sm leading-6 text-[#64748B]">
              Completed donations by scheduled date.
            </p>
          </div>
        </div>

        <div
          role="group"
          aria-label="Donation chart period"
          className="flex flex-wrap gap-2"
        >
          {periods.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={period === item}
              onClick={() => setPeriod(item)}
              className={`min-h-10 rounded-[5px] border px-3 text-sm font-semibold capitalize transition-colors ${
                period === item
                  ? "border-[#B91C1C] bg-[#B91C1C] text-white"
                  : "border-[#EADAD7] bg-white text-[#64748B] hover:bg-[#FFF0EE]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <p className="text-sm font-semibold text-[#64748B]">
          Total Completed Donations
        </p>

        <p className="mt-2 text-3xl font-extrabold text-[#B91C1C]">
          {total.toLocaleString("en-BD")}
        </p>

        <p className="mt-2 text-xs text-[#64748B]">
          {formatter.format(start)} - {formatter.format(today)}
          {" | Bangladesh time"}
        </p>
      </div>

      {total === 0 && (
        <p className="mt-5 rounded-[6px] bg-[#FFF7F5] px-4 py-3 text-sm text-[#64748B]">
          No completed donations in this period.
        </p>
      )}

      <div className="mt-6 overflow-x-auto">
        <div
          className="grid gap-3"
          style={{
            gridTemplateColumns: `repeat(${bars.length}, minmax(42px, 1fr))`,
            minWidth: bars.length * 54,
          }}
        >
          {bars.map((bar) => (
            <div
              key={bar.label}
              className="flex min-w-0 flex-col items-center"
            >
              <div className="flex h-44 w-full items-end justify-center border-b border-[#EADAD7]">
                <div className="flex h-full w-full max-w-14 flex-col justify-end">
                  <span className="mb-2 text-center text-xs font-bold text-[#1F2937]">
                    {bar.count}
                  </span>

                  <div
                    className="w-full rounded-t-[5px] bg-[#B91C1C] transition-[height] duration-300 motion-reduce:transition-none"
                    style={{
                      height: `${(bar.count / maximum) * 75}%`,
                    }}
                  />
                </div>
              </div>

              <span className="mt-3 text-center text-xs font-medium text-[#64748B]">
                {bar.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}
