"use client";
import { useEffect, useState } from "react";

/** Calories burned since midnight (ticking every second) next to what's eaten so far, and the gap between them. */
export function LiveBurn({ baseBurn, activeCounted, intake }: { baseBurn: number; activeCounted: number; intake: number }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!now) return <div className="h-[92px] rounded-xl bg-card-2" />;

  const secs = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const burned = (baseBurn * secs) / 86_400 + activeCounted;
  const fullDay = baseBurn + activeCounted;
  const running = burned - intake; // > 0: burned more than eaten so far
  // two bars on the same scale (the whole day's burn), so the gap between them is the deficit right now
  const scale = Math.max(fullDay, intake, 1);
  const pct = (v: number) => `${Math.min(100, (v / scale) * 100)}%`;
  const kcal = (v: number) => Math.round(v).toLocaleString();

  const rows = [
    // burned ticks up every second, so it shows a decimal to make the movement visible
    { label: "Burned", value: burned, text: burned.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 }), bar: "bg-warn/70" },
    { label: "Eaten", value: intake, text: kcal(intake), bar: running >= 0 ? "bg-brand" : "bg-bad" },
  ];

  return (
    <div className="rounded-xl border border-line bg-card-2 px-4 py-3">
      <div className="mb-2.5 flex items-baseline justify-between gap-3">
        <span className="text-xs font-medium text-muted">Right now</span>
        <span className={`font-bold tabular-nums ${running >= 0 ? "text-good" : "text-bad"}`}>
          {/* one decimal, so it ticks along with the burned counter */}
          {Math.abs(running).toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kcal{" "}
          {running >= 0 ? "deficit" : "over"}
        </span>
      </div>
      <div className="space-y-1.5">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center gap-3 text-xs">
            <span className="w-12 shrink-0 text-muted">{r.label}</span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-line">
              <div className={`h-full rounded-full ${r.bar}`} style={{ width: pct(r.value) }} />
            </div>
            <span className="w-14 shrink-0 text-right font-semibold tabular-nums">{r.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
