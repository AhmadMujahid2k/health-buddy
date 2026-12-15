import type { LucideIcon } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight md:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {/* the page's buttons, then the light/dark/auto switch (desktop; phones have it in the top bar) */}
      <div className="flex items-center gap-2">
        {actions}
        <span className="hidden md:inline-flex">
          <ThemeToggle compact />
        </span>
      </div>
    </header>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "good" | "bad" }) {
  return (
    <div>
      <div className="text-xs font-medium text-muted">{label}</div>
      <div className={`mt-0.5 text-lg font-bold tracking-tight ${tone === "good" ? "text-good" : tone === "bad" ? "text-bad" : ""}`}>
        {value}
      </div>
      {sub && <div className="text-xs text-muted">{sub}</div>}
    </div>
  );
}

export function KpiCard({
  icon: Icon, label, value, sub, tone,
}: { icon: LucideIcon; label: string; value: string; sub?: React.ReactNode; tone?: "good" | "bad" }) {
  return (
    <div className="card flex flex-col items-start gap-3 sm:flex-row sm:gap-3.5">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand sm:h-10 sm:w-10">
        <Icon size={19} />
      </span>
      <div className="min-w-0">
        <div className="text-xs font-medium text-muted">{label}</div>
        <div className={`text-lg font-extrabold tracking-tight whitespace-nowrap sm:text-xl ${tone === "good" ? "text-good" : tone === "bad" ? "text-bad" : ""}`}>
          {value}
        </div>
        {sub && <div className="truncate text-xs text-muted">{sub}</div>}
      </div>
    </div>
  );
}

export function Bar({
  label, value, max, unit, overIsBad, note,
}: { label: string; value: number; max: number; unit: string; overIsBad?: boolean; note?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  const over = value > max;
  const color = overIsBad && over ? "bg-bad" : "bg-brand";
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-sm">
        <span className="font-medium">
          {label}
          {note && <span className="ml-1.5 text-xs font-normal text-muted">{note}</span>}
        </span>
        <span className="text-muted">
          <b className="text-foreground">{Math.round(value).toLocaleString()}</b> / {max.toLocaleString()} {unit}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-line">
        <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Donut showing calories eaten vs target, remaining in the middle. */
/** A dashed arc of `len` along a circle of circumference `c`: 6-unit dashes with 4-unit gaps, then the rest empty. */
function dashes(len: number, c: number) {
  const parts: number[] = [];
  let used = 0;
  while (used + 6 <= len) { parts.push(6, 4); used += 10; }
  if (len - used > 0) parts.push(len - used, 0);
  parts.push(0, c);
  return parts.join(" ");
}

/**
 * A progress ring with a number in the middle. `overIsBad`: past the max the ring and number turn red (calories);
 * otherwise reaching the max is a win and the ring turns green (protein).
 */
export function Ring({
  value, max, unit, label, color = "var(--brand)", overIsBad = false, estimated = false,
}: {
  value: number; max: number; unit: string; label: string; color?: string; overIsBad?: boolean;
  /** an estimate, not a logged number: faded dashed arc and a "~" in front */
  estimated?: boolean;
}) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  const over = value > max;
  const stroke = over && overIsBad ? "var(--bad)" : !overIsBad && value >= max ? "var(--good)" : color;
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle cx="60" cy="60" r={r} fill="none" stroke="var(--line)" strokeWidth="10" />
          <circle
            cx="60" cy="60" r={r} fill="none" strokeWidth="10" strokeLinecap={estimated ? "butt" : "round"}
            stroke={stroke}
            strokeDasharray={estimated ? dashes(c * pct, c) : `${c * pct} ${c}`}
            opacity={pct > 0 ? (estimated ? 0.55 : 1) : 0}
          />
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <div className={`text-2xl font-extrabold tracking-tight ${over && overIsBad ? "text-bad" : ""}`}>
              {estimated ? "~" : ""}{Math.round(value).toLocaleString()}
            </div>
            <div className="text-[11px] font-medium text-muted">{unit}</div>
          </div>
        </div>
      </div>
      <div className="text-xs text-muted">
        {label} · of {Math.round(max).toLocaleString()}
      </div>
    </div>
  );
}
