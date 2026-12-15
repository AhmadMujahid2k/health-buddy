"use client";
import { CartesianGrid, ComposedChart, Line, ReferenceLine, Tooltip, XAxis, YAxis } from "recharts";
import { CheckCircle2, Clock, Flag, AlertTriangle } from "lucide-react";
import { PLAN_COLORS } from "@/components/Charts";

export type GoalChart = {
  n: number;
  label: string | null;
  fromWeight: number;
  fromDate: string;
  weight: number;
  date: string;
  status: "reached" | "active" | "upcoming" | "missed";
  /** First day a weigh-in was at or under the target. */
  reached: string | null;
  daysLeft: number | null;
  /** The latest weigh-in in this goal's stretch, and how far under the plan it was. */
  last: { date: string; weight: number; ahead: number } | null;
  lowest: number | null;
  days: { date: string; plan: number; weight: number | null }[];
};

const axis = { stroke: "var(--muted)", fontSize: 11, tickLine: false, axisLine: false } as const;
const day = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const kg = (n: number) => n.toFixed(2).replace(/\.?0+$/, "");

const STATUS = {
  reached: { icon: CheckCircle2, cls: "bg-good-soft text-good" },
  active: { icon: Flag, cls: "bg-brand-soft text-brand" },
  upcoming: { icon: Clock, cls: "bg-card-2 text-muted" },
  missed: { icon: AlertTriangle, cls: "bg-warn-soft text-warn" },
} as const;

function statusText(g: GoalChart) {
  if (g.status === "reached") return `Reached ${day(g.reached!)}`;
  if (g.status === "active") return `In progress · ${g.daysLeft} days left`;
  if (g.status === "upcoming") return `Starts ${day(g.fromDate)}`;
  return "Date passed";
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" }) {
  return (
    <div>
      <div className="text-xs text-muted">{label}</div>
      <div className={`font-bold ${tone === "good" ? "text-good" : tone === "bad" ? "text-bad" : ""}`}>{value}</div>
    </div>
  );
}

/** One card per goal: status, a few numbers, and that goal's plan line with the weigh-ins inside it. */
export function GoalCharts({ goals }: { goals: GoalChart[] }) {
  return (
    <div className="grid gap-5">
      {goals.map((g) => {
        const color = PLAN_COLORS[(g.n - 1) % PLAN_COLORS.length];
        const s = STATUS[g.status];
        const values = g.days.flatMap((d) => (d.weight != null ? [d.plan, d.weight] : [d.plan]));
        // even whole-kg steps (1, 2 or 5 kg) so the axis reads 96 · 98 · 100…, not 97 · 101 · 105
        const span = Math.max(...values) - Math.min(...values) + 1;
        const step = span > 16 ? 5 : span > 6 ? 2 : 1;
        const lo = Math.floor((Math.min(...values) - 0.5) / step) * step;
        const hi = Math.ceil((Math.max(...values) + 0.5) / step) * step;
        const ticks = Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
        const data = g.days.map((d) => ({ ...d, label: day(d.date) }));
        return (
          <section key={g.n} className="card min-w-0 overflow-hidden">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-bold">
                  <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: color }} />
                  Goal {g.n} · {kg(g.fromWeight)} → {kg(g.weight)} kg
                </h2>
                <p className="text-xs text-muted">
                  {g.label ? `${g.label} · ` : ""}{day(g.fromDate)} → {day(g.date)} {g.date.slice(0, 4)}
                </p>
              </div>
              <span className={`chip shrink-0 whitespace-nowrap ${s.cls}`}>
                <s.icon size={14} /> {statusText(g)}
              </span>
            </div>

            {g.status !== "upcoming" && (
              <div className="mb-3 grid grid-cols-2 gap-3 rounded-xl bg-card-2 p-3 sm:grid-cols-4">
                <Stat label="Target" value={`${kg(g.weight)} kg by ${day(g.date)}`} />
                <Stat label={g.status === "reached" ? "Latest in this stretch" : "Now"} value={g.last ? `${kg(g.last.weight)} kg` : "–"} />
                <Stat label="Lowest" value={g.lowest != null ? `${kg(g.lowest)} kg` : "–"} />
                <Stat
                  label={g.last && g.last.ahead < 0 ? "Behind plan" : "Ahead of plan"}
                  value={g.last ? `${kg(Math.abs(g.last.ahead))} kg` : "–"}
                  tone={g.last ? (g.last.ahead >= 0 ? "good" : "bad") : undefined}
                />
              </div>
            )}

            <ComposedChart responsive style={{ width: "100%", height: 240 }} data={data} margin={{ left: -18, right: 8, top: 8 }}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="label" {...axis} minTickGap={16} />
              <YAxis domain={[lo, hi]} ticks={ticks} {...axis} />
              <Tooltip
                cursor={{ stroke: "var(--line)" }}
                contentStyle={{
                  background: "var(--card)", border: "1px solid var(--line)", borderRadius: 10,
                  color: "var(--foreground)", fontSize: 12, boxShadow: "var(--shadow)",
                }}
                labelStyle={{ fontWeight: 700, marginBottom: 2 }}
              />
              <ReferenceLine y={g.weight} stroke={color} strokeOpacity={0.5} strokeDasharray="2 4"
                label={{ value: `${kg(g.weight)} kg`, position: "insideTopRight", fill: "var(--muted)", fontSize: 11 }} />
              <Line isAnimationActive={false} name={`Goal ${g.n}`} dataKey="plan" stroke={color} strokeWidth={2} strokeDasharray="6 5" dot={false} />
              <Line isAnimationActive={false} name="Weight" dataKey="weight" stroke="var(--chart-1)" strokeWidth={2} connectNulls
                dot={{ r: 3.5, fill: "var(--chart-1)", stroke: "var(--card)", strokeWidth: 2 }} activeDot={{ r: 5 }} />
            </ComposedChart>
          </section>
        );
      })}
    </div>
  );
}
