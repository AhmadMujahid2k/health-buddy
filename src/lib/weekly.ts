import { addDays, daysBetween } from "./calc";
import type { DayStats } from "./types";

export type Week = ReturnType<typeof weekly>[number];

/** The Monday of the week `date` falls in. */
export const mondayOf = (date: string) => addDays(date, -((new Date(date + "T12:00:00Z").getUTCDay() + 6) % 7));

/**
 * Week-by-week averages and totals, newest week first. Weeks run Monday to Sunday; week 1 starts on the
 * start date, so it's shorter when the journey began mid-week.
 */
export function weekly(stats: DayStats[]) {
  const weeks: {
    week: number; start: string; end: string; length: number; avgWeight: number | null; avgIntake: number | null;
    deficit: number; days: number; avgSteps: number | null; km: number; avgProtein: number | null;
  }[] = [];
  // days of the first calendar week that came before the start date (0 = Monday start)
  const missed = stats.length ? daysBetween(mondayOf(stats[0].date), stats[0].date) : 0;
  for (const s of stats) {
    const w = Math.floor((s.dayNo - 1 + missed) / 7);
    (weeks[w] ??= {
      week: w + 1, start: s.date, end: s.date, length: w === 0 ? 7 - missed : 7, avgWeight: null, avgIntake: null, deficit: 0, days: 0,
      avgSteps: null, km: 0, avgProtein: null,
    }).end = s.date;
  }
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  for (const wk of weeks) {
    const ds = stats.filter((s) => s.date >= wk.start && s.date <= wk.end);
    // today is still being logged: leave it out of averages and totals until it's over
    const done = ds.filter((s) => !s.partial);
    const logged = done.filter((s) => s.logged);
    wk.days = ds.length;
    wk.avgWeight = avg(ds.flatMap((s) => (s.weight != null ? [s.weight] : [])));
    wk.avgIntake = avg(logged.map((s) => s.intake));
    wk.avgProtein = avg(logged.map((s) => s.protein));
    wk.avgSteps = avg(ds.flatMap((s) => (s.steps != null ? [s.steps] : [])));
    wk.km = ds.reduce((a, s) => a + (s.km ?? 0), 0);
    wk.deficit = done.reduce((a, s) => a + s.deficit, 0);
  }
  return weeks.reverse();
}
