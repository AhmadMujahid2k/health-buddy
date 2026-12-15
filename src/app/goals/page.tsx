import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getStats } from "@/lib/queries";
import { addDays, daysBetween, today } from "@/lib/calc";
import { PageHeader } from "@/components/ui";
import { GoalCharts, type GoalChart } from "@/components/GoalCharts";
import { ArrowLeft } from "lucide-react";

export default function GoalsPage() {
  return (
    <Suspense fallback={<p className="py-20 text-center text-muted">Loading…</p>}>
      <Goals />
    </Suspense>
  );
}

/**
 * One chart per goal: its own stretch of the plan (from the previous goal, or the start, to this one) and the
 * weigh-ins inside it. Upcoming goals show only their plan line.
 */
async function Goals() {
  await connection();
  const t = today();
  const { profile: p, stats } = getStats(t);
  const weightOn = new Map(stats.filter((s) => s.weight != null).map((s) => [s.date, s.weight as number]));

  const goals: GoalChart[] = p.milestones.map((m, k) => {
    const prev = p.milestones[k - 1];
    const from = prev ? { weight: prev.weight, date: prev.date } : { weight: p.start_weight, date: p.start_date };
    const total = Math.max(1, daysBetween(from.date, m.date));
    const days = Array.from({ length: total + 1 }, (_, i) => {
      const date = addDays(from.date, i);
      return {
        date,
        plan: Math.round((from.weight - ((from.weight - m.weight) * i) / total) * 100) / 100,
        weight: date <= t ? weightOn.get(date) ?? null : null,
      };
    });
    const weighed = days.filter((d) => d.weight != null) as { date: string; plan: number; weight: number }[];
    const last = weighed.at(-1) ?? null;
    const reached = weighed.find((d) => d.weight <= m.weight)?.date ?? null;
    const status: GoalChart["status"] =
      t < from.date ? "upcoming" : reached ? "reached" : t > m.date ? "missed" : "active";
    return {
      n: k + 1,
      label: m.label,
      fromWeight: from.weight,
      fromDate: from.date,
      weight: m.weight,
      date: m.date,
      status,
      reached,
      daysLeft: status === "active" ? daysBetween(t, m.date) : null,
      last: last && { date: last.date, weight: last.weight, ahead: Math.round((last.plan - last.weight) * 100) / 100 },
      lowest: weighed.length ? Math.min(...weighed.map((d) => d.weight)) : null,
      days,
    };
  });

  return (
    <div>
      <PageHeader
        title="Goals"
        subtitle="Each goal's own stretch of the plan, with your weigh-ins along the way"
        actions={<Link href="/" className="btn btn-ghost"><ArrowLeft size={16} /> Dashboard</Link>}
      />
      {goals.length ? (
        <GoalCharts goals={goals} />
      ) : (
        <p className="card text-sm text-muted">No goals yet. Add milestones in Settings.</p>
      )}
    </div>
  );
}
