"use client";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, LabelList, Tooltip, XAxis, YAxis } from "recharts";
import type { FoodCount } from "@/lib/queries";

const RANGES = [
  { key: "all", label: "My journey" },
  { key: "month", label: "This month" },
  { key: "week", label: "This week" },
] as const;
const METRICS = [
  { key: "qty", label: "Amount" },
  { key: "kcal", label: "kcal" },
] as const;

type RangeKey = (typeof RANGES)[number]["key"];
type MetricKey = (typeof METRICS)[number]["key"];

/** How many foods the chart can show; 10 by default. */
const TOP_OPTIONS = [5, 10, 15, 20, 30] as const;
const axis = { stroke: "var(--muted)", fontSize: 11, tickLine: false, axisLine: false } as const;

/** Shortens a food name for the axis: drops the "(…)" detail and cuts long names; the tooltip shows the full name. */
function short(name: string) {
  const s = name.replace(/\s*\(.*\)\s*/g, " ").trim();
  return s.length > 16 ? `${s.slice(0, 15)}…` : s;
}

/** "94 pieces", "1 cup", "9.2 × 200 g" (a portion size stays as it is), "4.5 cup cooked". */
function amount(qty: number, unit: string) {
  if (/^\d/.test(unit)) return `${qty} × ${unit}`;
  return `${qty} ${qty === 1 || unit.includes(" ") ? unit : `${unit}s`}`;
}

function Toggle<K extends string>({ options, value, onChange, label }: {
  options: readonly { key: K; label: string }[]; value: K; onChange: (k: K) => void; label: string;
}) {
  return (
    <div className="inline-flex rounded-xl border border-line bg-card p-1" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          aria-pressed={value === o.key}
          onClick={() => onChange(o.key)}
          className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
            value === o.key ? "bg-brand text-on-brand" : "text-muted hover:text-foreground"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Dashboard card: the foods eaten most, biggest on the left, for the whole journey, this month or this week. */
export function FoodCounter({ data }: { data: Record<RangeKey, FoodCount[]> }) {
  const [range, setRange] = useState<RangeKey>("all");
  const [metric, setMetric] = useState<MetricKey>("qty");
  const [top, setTop] = useState<number>(10);
  const all = data[range];
  const rows = [...all].sort((a, b) => b[metric] - a[metric] || b.qty - a.qty).slice(0, top)
    .map((f) => ({ ...f, label: short(f.name) }));
  const totalTimes = all.reduce((a, f) => a + f.times, 0);

  return (
    <section className="card min-w-0 overflow-hidden">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-bold">Food counter</h2>
          <p className="text-xs text-muted">
            {all.length
              ? `Your top ${Math.min(top, all.length)} of ${all.length} foods · ${totalTimes.toLocaleString()} items logged`
              : "Nothing logged in this period yet"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Toggle options={RANGES} value={range} onChange={setRange} label="Period" />
          <Toggle options={METRICS} value={metric} onChange={setMetric} label="Rank by" />
          <label className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-2.5 text-xs font-semibold text-muted">
            Top
            <select
              value={top}
              onChange={(e) => setTop(Number(e.target.value))}
              className="bg-transparent py-1.5 font-semibold text-foreground outline-none"
              aria-label="How many foods to show"
            >
              {TOP_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        </div>
      </div>
      {rows.length > 0 && (
        <BarChart
          responsive
          style={{ width: "100%", height: 280 }}
          data={rows}
          margin={{ left: -18, right: 8, top: 18, bottom: 4 }}
          barCategoryGap="22%"
        >
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis dataKey="label" {...axis} interval={0} angle={top > 15 ? -60 : -35} textAnchor="end" height={top > 15 ? 90 : 70} />
          <YAxis {...axis} allowDecimals={false} />
          <Tooltip
            cursor={{ fill: "var(--card-2)" }}
            contentStyle={{
              background: "var(--card)", border: "1px solid var(--line)", borderRadius: 10,
              color: "var(--foreground)", fontSize: 12, boxShadow: "var(--shadow)",
            }}
            labelFormatter={(_l, p) => p?.[0]?.payload.name ?? ""}
            formatter={(_v, _n, item) => [
              `${amount(item.payload.qty, item.payload.unit)} · ${item.payload.times}× logged · ${Number(item.payload.kcal).toLocaleString()} kcal`,
              "Eaten",
            ]}
          />
          <Bar isAnimationActive={false} dataKey={metric} fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={top > 15 ? 22 : 36}>
            <LabelList
              dataKey={metric}
              position="top"
              fontSize={11}
              fill="var(--muted)"
              // bar labels are rounded (90 cups); the tooltip keeps the exact amount (90.2)
              formatter={(v) => (metric === "kcal" ? `${(Number(v) / 1000).toFixed(1)}k` : String(Math.round(Number(v))))}
            />
          </Bar>
        </BarChart>
      )}
    </section>
  );
}
