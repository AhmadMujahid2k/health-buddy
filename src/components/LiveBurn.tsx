"use client";
import { useEffect, useState } from "react";
import { Flame } from "lucide-react";

/** Calories burned since midnight, ticking every second, and the running balance against what's eaten. */
export function LiveBurn({ baseBurn, activeCounted, intake }: { baseBurn: number; activeCounted: number; intake: number }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!now) return <div className="h-[68px] rounded-xl bg-card-2" />;

  const secs = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const burned = (baseBurn * secs) / 86_400 + activeCounted;
  const running = burned - intake;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-card-2 px-4 py-3">
      <div className="flex items-center gap-3">
        <span className="hb-flame grid h-10 w-10 place-items-center rounded-full bg-warn-soft text-warn">
          <Flame size={20} />
        </span>
        <div>
          <div className="text-xs font-medium text-muted">Burned so far today</div>
          <div className="text-xl font-extrabold tracking-tight tabular-nums">
            {burned.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
            <span className="ml-1 text-sm font-semibold text-muted">kcal</span>
          </div>
        </div>
      </div>
      <div className="text-right">
        <div className="text-xs font-medium text-muted">Running balance</div>
        <div className={`text-lg font-bold tabular-nums ${running >= 0 ? "text-good" : "text-bad"}`}>
          {running >= 0 ? "−" : "+"}
          {Math.abs(Math.round(running)).toLocaleString()} kcal
        </div>
      </div>
    </div>
  );
}
