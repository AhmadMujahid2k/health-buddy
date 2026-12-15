"use client";
import { useEffect, useState } from "react";
import { Ring } from "./ui";

/** Steps are walked between these hours; before 11 am the estimate is 0, after 11 pm it's the full target. */
const DAY_START = 11;
const DAY_END = 23;

/**
 * Today's steps ring. Steps are only logged at night, so until then it shows an estimate: the step target spread
 * evenly over 11 am – 11 pm, by the current time (refreshed every minute). Once real steps are logged it shows those.
 */
export function StepsRing({ steps, target }: { steps: number | null; target: number }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  if (steps != null) return <Ring value={steps} max={target} unit="steps" label="Steps" color="var(--chart-1)" />;
  if (!now) return <Ring value={0} max={target} unit="steps (est.)" label="Steps" color="var(--chart-1)" estimated />;
  const hours = now.getHours() + now.getMinutes() / 60;
  const frac = Math.min(1, Math.max(0, (hours - DAY_START) / (DAY_END - DAY_START)));
  return <Ring value={target * frac} max={target} unit="steps (est.)" label="Steps" color="var(--chart-1)" estimated />;
}
