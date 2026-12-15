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

  if (!now) return <div className="h-[104px] rounded-xl bg-card-2" />;

  const secs = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const dayFrac = secs / 86_400;
  const burned = baseBurn * dayFrac + activeCounted;
  const fullDay = baseBurn + activeCounted;
  const running = burned - intake; // > 0: burned more than eaten so far
  // the bar is the whole day's burn: orange = burned so far (it moves with the clock), blue = eaten so far,
  // and the orange showing past the blue is the deficit right now
  const scale = Math.max(fullDay, intake, 1);
  const pct = (v: number) => `${Math.min(100, (v / scale) * 100)}%`;
  const kcal = (v: number) => Math.round(v).toLocaleString();
  const clock = now.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });

  return (
    <div className="rounded-xl border border-line bg-card-2 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="flex items-center gap-2.5">
          <span className="hb-flame grid h-8 w-8 place-items-center rounded-full bg-warn-soft text-warn">
            <Flame size={16} />
          </span>
          <div>
            <div className="text-xs font-medium text-muted">Burned so far · {Math.round(dayFrac * 100)}% of the day</div>
            <div className="font-extrabold tracking-tight tabular-nums">
              {burned.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
              <span className="ml-1 text-xs font-semibold text-muted">kcal</span>
            </div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs font-medium text-muted">{running >= 0 ? "Deficit right now" : "Over right now"}</div>
          <div className={`font-bold tabular-nums ${running >= 0 ? "text-good" : "text-bad"}`}>{kcal(Math.abs(running))} kcal</div>
        </div>
      </div>

      <div className="relative mt-3 h-3 overflow-hidden rounded-full bg-line" role="img"
        aria-label={`Burned ${kcal(burned)} of ${kcal(fullDay)} kcal, eaten ${kcal(intake)} kcal`}>
        <div className="absolute inset-y-0 left-0 rounded-full bg-warn/70 transition-[width] duration-1000" style={{ width: pct(burned) }} />
        <div className={`absolute inset-y-0 left-0 rounded-full ${running >= 0 ? "bg-brand" : "bg-bad"}`} style={{ width: pct(intake) }} />
      </div>
      <div className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-[11px] text-muted">
        <span className="flex items-center gap-1">
          <span className={`h-2 w-2 rounded-full ${running >= 0 ? "bg-brand" : "bg-bad"}`} /> Eaten {kcal(intake)}
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-warn/70" /> Burned {kcal(burned)} · now {clock}
        </span>
        <span>Full day {kcal(fullDay)}</span>
      </div>
    </div>
  );
}
