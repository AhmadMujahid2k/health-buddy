import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { foodCounts, getEvents, getStats } from "@/lib/queries";
import { activeMilestone, addDays, ageOn, bmi, bmiCategory, daysBetween, fmt, goalStatus, today } from "@/lib/calc";
import { Charts } from "@/components/Charts";
import { InsightsTicker } from "@/components/InsightsTicker";
import { JourneyMap } from "@/components/JourneyMap";
import { LiveBurn } from "@/components/LiveBurn";
import { Streaks } from "@/components/Streaks";
import { getInsights, getStreaks, journeyState } from "@/lib/insights";
import { BLOCKS, hiddenSections, type BlockKey } from "@/lib/sections";
import { DashboardBlocks } from "@/components/DashboardBlocks";
import { kindOf, planEvents } from "@/lib/events";
import { realBurn } from "@/lib/tdee";
import { fastDay, ramadanPhase, ramadanWeights } from "@/lib/ramadan";
import { clock } from "@/lib/prayer";
import { RealBurnCard } from "@/components/RealBurnCard";
import { DayList } from "@/components/DayList";
import { WeeklyTable } from "@/components/WeeklyTable";
import { FoodCounter } from "@/components/FoodCounter";
import { weekly } from "@/lib/weekly";
import { BodyProgress } from "@/components/BodyProgress";
import { Bar, CalorieRing, KpiCard, PageHeader, Stat } from "@/components/ui";
import { AlertTriangle, ArrowUpDown, CalendarDays, CalendarHeart, Moon, CheckCircle2, Download, Flame, PiggyBank, Plus, Scale, TrendingDown } from "lucide-react";

export default function Home(props: PageProps<"/">) {
  return (
    <Suspense fallback={<p className="py-20 text-center text-muted">Loading dashboard…</p>}>
      <Dashboard searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  await connection();
  const arranging = (await searchParams).arrange === "1";
  const t = today();
  const { profile: p, stats } = getStats(t);
  const todayS = stats.find((s) => s.date === t) ?? stats.at(-1)!;
  const weighIns = stats.filter((s) => s.weight != null);
  const last = weighIns.at(-1);
  const current = last?.weight ?? p.start_weight;
  const lost = p.start_weight - current;
  const b = bmi(p, current);

  const planned = last?.goalPath ?? null;
  const m = activeMilestone(p, t);
  const status = goalStatus(current, planned, m?.weight ?? null);
  const daysLeft = m ? Math.max(0, daysBetween(t, m.date)) : null;
  const kgLeft = m ? Math.max(0, current - m.weight) : null;
  const pace = daysLeft && kgLeft != null ? kgLeft / (daysLeft / 7) : null;
  // when you'd reach the goal at your actual pace: a straight-line fit through the last 28 days of weigh-ins
  // (a fit, not first-vs-last, so one salty morning doesn't swing it); only when you're losing and still above it
  const eta = (() => {
    if (!m || !kgLeft) return null;
    const pts = weighIns.filter((s) => s.date > addDays(t, -28) && s.date <= t).map((s) => [daysBetween(t, s.date), s.weight!] as const);
    if (pts.length < 5) return null;
    const mx = pts.reduce((a, [x]) => a + x, 0) / pts.length;
    const my = pts.reduce((a, [, y]) => a + y, 0) / pts.length;
    const slope = pts.reduce((a, [x, y]) => a + (x - mx) * (y - my), 0) / pts.reduce((a, [x]) => a + (x - mx) ** 2, 0);
    if (!(slope < 0)) return null;
    return { date: addDays(t, Math.ceil(kgLeft / -slope)), perWeek: -slope * 7 };
  })();

  const weeks = weekly(stats);
  const totalDeficit = todayS.cumDeficit;

  const goalTotal = m ? m.fromWeight - m.weight : 0;
  const goalPct = m && goalTotal > 0 ? Math.min(100, Math.max(0, ((m.fromWeight - current) / goalTotal) * 100)) : 0;
  const good = status === "ON TRACK" || status === "GOAL REACHED";
  const ahead = planned != null ? planned - current : null;

  const hidden = hiddenSections(p.hidden_sections);
  const show = (key: string) => !hidden.has(key);
  const showToday = show("today");
  const showMilestone = show("milestone") && m != null;
  const showStreaks = show("streaks");
  const showJourney = show("journey");
  // Ramadan: on fasting days the eating window is iftar → sehri
  const rPhase = ramadanPhase(p, t);
  const fast = rPhase?.kind === "fasting" ? fastDay(p, t, rPhase.day) : null;
  const rWeights = rPhase?.kind === "guard" ? ramadanWeights(p, stats, t) : null;
  // the next event in the coming month, or one whose save-up days have started
  const nextEvent = show("events")
    ? planEvents(getEvents(), stats, t, current).find((e) => e.daysLeft >= 0 && (e.daysLeft <= 30 || e.bank?.today))
    : undefined;

  // the plan line is split per milestone (goal 1, goal 2, …) so each stretch gets its own colour; a milestone's
  // own date also starts the next stretch, so the line stays joined
  const ms = p.milestones;
  const planKeys = (date: string, v: number | null) => {
    const out: Record<string, number | null> = {};
    if (v == null || !ms.length) return out;
    let k = ms.findIndex((m) => date <= m.date);
    if (k < 0) k = ms.length - 1;
    out[`plan${k}`] = v;
    if (ms[k].date === date && k + 1 < ms.length) out[`plan${k + 1}`] = v;
    return out;
  };

  // the weight chart shows every day; the others only the last 14, so they only get those
  const chartDays = stats.map((s) => ({
    date: new Date(s.date + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
    weight: s.weight,
    goal: s.goalPath != null ? Math.round(s.goalPath * 100) / 100 : null,
    ...planKeys(s.date, s.goalPath != null ? Math.round(s.goalPath * 100) / 100 : null),
    intake: s.logged ? Math.round(s.intake) : null,
    burn: Math.round(s.totalBurn),
    protein: s.logged ? Math.round(s.protein) : null,
    steps: s.steps,
    km: s.km != null ? Math.round(s.km * 100) / 100 : null,
  }));
  const chartProps = {
    kcalTarget: p.kcal_target,
    proteinTarget: p.protein_target,
    stepTarget: p.step_target,
    planLabels: ms.map((m) => `Plan to ${m.weight}`),
  };
  // a Record, so TypeScript insists every dashboard card is here
  const cards: Record<BlockKey, React.ReactNode> = {
    insights: show("insights") && <InsightsTicker items={getInsights(p, stats, t)} />,
    ramadan: rPhase && show("ramadan") && (
      <Link href="/ramadan" className="card flex flex-wrap items-center gap-x-5 gap-y-2 py-3 text-sm transition hover:border-brand">
        <span className="flex items-center gap-2 font-semibold">
          <Moon size={16} className="text-brand" />
          {rPhase.kind === "upcoming" && `Ramadan starts in ${rPhase.daysUntil} day${rPhase.daysUntil === 1 ? "" : "s"}`}
          {rPhase.kind === "fasting" && `Ramadan · day ${rPhase.day} of ${rPhase.of}`}
          {rPhase.kind === "guard" && `Post-Eid guard · day ${rPhase.daysSinceEid} of 28`}
        </span>
        {fast && (
          <span className="text-muted">
            Sehri ends {clock(fast.sehriEnds)} · Iftar {clock(fast.iftar)} · {Math.floor(fast.fastMin / 60)}h {fast.fastMin % 60}m fast
          </span>
        )}
        {rWeights?.eid != null && rWeights.now != null && (
          <span className={rWeights.now - rWeights.eid > 0.5 ? "text-bad" : "text-good"}>
            {rWeights.now - rWeights.eid > 0 ? "+" : "−"}{fmt(Math.abs(rWeights.now - rWeights.eid), 1)} kg since Eid
          </span>
        )}
      </Link>
    ),
    events: nextEvent && (
      <Link href="/events" className="card flex flex-wrap items-center gap-x-5 gap-y-2 py-3 text-sm transition hover:border-brand">
        <span className="flex items-center gap-2 font-semibold">
          <CalendarHeart size={16} className="text-brand" />
          {kindOf(nextEvent.event.kind).emoji} {nextEvent.event.name}
          <span className="font-normal text-muted">
            · {nextEvent.daysLeft === 0 ? "today" : nextEvent.daysLeft === 1 ? "tomorrow" : `in ${nextEvent.daysLeft} days`}
          </span>
        </span>
        {nextEvent.forecast != null && <span className="text-muted">~{fmt(nextEvent.forecast, 1)} kg on the day</span>}
        {nextEvent.event.target_weight != null && nextEvent.kcalGap != null && current > nextEvent.event.target_weight && (
          <span className={nextEvent.kcalGap > 0 ? "text-bad" : "text-good"}>
            {nextEvent.kcalGap > 0
              ? `${fmt(Math.ceil(nextEvent.kcalGap / 10) * 10)} kcal/day short of ${fmt(nextEvent.event.target_weight, 1)} kg`
              : `on time for ${fmt(nextEvent.event.target_weight, 1)} kg`}
          </span>
        )}
        {nextEvent.bank?.today && (
          <span className="flex items-center gap-1.5 text-brand">
            <PiggyBank size={14} /> save ~{fmt(nextEvent.bank.perDay)} kcal today
          </span>
        )}
      </Link>
    ),
    kpis: show("kpis") && (
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard icon={Scale} label="Current weight" value={`${fmt(current, 2)} kg`} sub={`BMI ${fmt(b, 1)} · ${bmiCategory(b)}`} />
        <KpiCard
          icon={TrendingDown}
          label="Weight lost"
          value={`${lost >= 0 ? "−" : "+"}${fmt(Math.abs(lost), 2)} kg`}
          sub={`started at ${fmt(p.start_weight, 1)} kg`}
          tone={lost > 0 ? "good" : "bad"}
        />
        <KpiCard icon={Flame} label="Est. fat lost" value={`${fmt(totalDeficit / 7700, 2)} kg`} sub={`${fmt(totalDeficit)} kcal total deficit`} tone={totalDeficit > 0 ? "good" : undefined} />
        <KpiCard
          icon={CalendarDays}
          label="Days in journey"
          value={`Day ${todayS.dayNo}`}
          sub={`since ${new Date(p.start_date + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`}
        />
      </section>
    ),
    goal: (showToday || showMilestone) && (
      <section className={`grid gap-5 ${showToday && showMilestone ? "lg:grid-cols-3" : ""}`}>
        {/* Today */}
        {showToday && (
        <div className={`card ${showMilestone ? "lg:col-span-2" : ""}`}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold">Today</h2>
            <span className="text-xs text-muted">Target {fmt(p.kcal_target)} kcal · {p.protein_target} g protein</span>
          </div>
          {todayS.date === t && (
            <div className="mb-5">
              <LiveBurn
                baseBurn={todayS.baseBurn}
                activeCounted={todayS.activeCounted}
                intake={todayS.intake}
              />
            </div>
          )}
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <CalorieRing eaten={todayS.intake} target={p.kcal_target} />
            <div className="w-full flex-1 space-y-4">
              <Bar label="Calories eaten" value={todayS.intake} max={p.kcal_target} unit="kcal" overIsBad />
              <Bar label="Protein" value={todayS.protein} max={p.protein_target} unit="g" />
              {/* no steps bar: steps are logged at night, so it sat empty all day */}
            </div>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-3 rounded-xl bg-card-2 p-3 text-center">
            {/* calories still available against the daily target (negative = over) */}
            <Stat
              label={todayS.intake > p.kcal_target ? "Kcal over" : "Kcal left"}
              value={fmt(Math.abs(p.kcal_target - todayS.intake))}
              sub={`of ${fmt(p.kcal_target)} target`}
              tone={todayS.intake > p.kcal_target ? "bad" : undefined}
            />
            {/* BMR × activity factor for the whole day; walking (watch kcal) is added on top at night */}
            <Stat label="Base Burn" value={fmt(todayS.baseBurn)} sub="before walking is added" />
            {/* the whole day's burn minus what's eaten so far (the live "Deficit right now" above uses the burn so far) */}
            <Stat label="Day's deficit" value={todayS.logged ? fmt(todayS.deficit) : "–"} sub="if you eat nothing more" tone={todayS.deficit > 0 ? "good" : undefined} />
          </div>
        </div>
        )}

        {/* Milestone goal */}
        {showMilestone && m ? (
          <div className="card flex flex-col">
            {/* the goal's name on one line; the status chip sits in the footer so the name has the full width */}
            <h2 className="truncate font-bold" title={m.label ?? undefined}>🎯 {m.label ?? "Milestone"}</h2>
            <div className="mt-5">
              <div className="mb-1.5 flex justify-between text-xs text-muted">
                <span>{fmt(m.fromWeight, 1)} kg</span>
                <span className="font-semibold text-foreground">{fmt(goalPct, 0)}%</span>
                <span>{fmt(m.weight, 1)} kg</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-line">
                <div className="h-full rounded-full bg-brand" style={{ width: `${goalPct}%` }} />
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <Stat label="Start date" value={shortDate(m.fromDate)} />
              <Stat label="End date" value={shortDate(m.date)} />
              <Stat label="Now" value={`${fmt(current, 2)} kg`} />
              <Stat label="Plan says" value={planned != null ? `${fmt(planned, 2)} kg` : "–"} />
              <Stat
                label={ahead != null && ahead >= 0 ? "Ahead of plan" : "Behind plan"}
                value={ahead != null ? `${fmt(Math.abs(ahead), 2)} kg` : "–"}
                tone={ahead != null && ahead >= 0 ? "good" : "bad"}
              />
              <Stat label="Days left" value={daysLeft != null ? String(daysLeft) : "–"} />
            </div>
            {/* footer: what's needed, then the estimate on the left and the status on the right of the same line */}
            <div className="mt-auto space-y-1 pt-4 text-xs text-muted">
              <p>
                {kgLeft != null && `${fmt(kgLeft, 2)} kg to go`}
                {pace != null && ` · needs ${fmt(pace, 2)} kg/week`}
              </p>
              <div className="flex items-center justify-between gap-2">
                {eta ? (
                  <p className="whitespace-nowrap" title={`At your last 4 weeks' pace: ${fmt(eta.perWeek, 2)} kg/week`}>
                    At your pace: <span className="font-semibold text-foreground">~{shortDate(eta.date)}</span>
                  </p>
                ) : <span />}
                {status && (
                  <span className={`chip shrink-0 whitespace-nowrap ${good ? "bg-good-soft text-good" : "bg-warn-soft text-warn"}`}>
                    {good ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                    {status === "ON TRACK" ? "On track" : status.charAt(0) + status.slice(1).toLowerCase()}
                  </span>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </section>
    ),
    body: show("body") && (
      <BodyProgress
        heightCm={p.height_cm}
        startWeight={p.start_weight}
        currentWeight={current}
        goalWeight={p.goal_weight}
        age={ageOn(p.dob, t)}
        male={p.sex === "male"}
      />
    ),
    realburn: show("realburn") && (() => {
      const rb = realBurn(stats.filter((s) => s.date <= t), t);
      return rb ? <RealBurnCard data={rb} /> : null;
        })(),
    activity: (showStreaks || showJourney) && (
      <section className={`grid gap-5 ${showStreaks && showJourney ? "lg:grid-cols-5" : ""}`}>
        {showStreaks && (
        <div className={showJourney ? "lg:col-span-2" : ""}>
          <Streaks items={getStreaks(p, stats, t)} />
        </div>
        )}
        {showJourney && (
        <div className={`min-w-0 ${showStreaks ? "lg:col-span-3" : ""}`}>
          <JourneyMap
            state={journeyState(stats, t)}
            totalKm={stats.filter((s) => s.date <= t).reduce((a, s) => a + (s.km ?? 0), 0)}
          />
        </div>
        )}
      </section>
    ),
    // the whole weight card opens the Goals page, with one chart per goal
    chart_weight: show("chart_weight") && (
      <Link href="/goals" className="block rounded-2xl transition hover:opacity-95" title="Open each goal's chart">
        <Charts {...chartProps} days={chartDays} only="chart_weight" />
      </Link>
    ),
    chart_calories: show("chart_calories") && <Charts {...chartProps} days={chartDays.slice(-14)} only="chart_calories" />,
    chart_protein: show("chart_protein") && <Charts {...chartProps} days={chartDays.slice(-14)} only="chart_protein" />,
    chart_steps: show("chart_steps") && <Charts {...chartProps} days={chartDays.slice(-14)} only="chart_steps" />,
    // "This week" is the journey week, the same weeks as the Weekly summary (week 1 starts on the start date)
    foods: show("foods") && (
      <FoodCounter
        data={{
          all: foodCounts(p.start_date, t),
          month: foodCounts(t.slice(0, 8) + "01", t),
          week: foodCounts(addDays(p.start_date, Math.floor((todayS.dayNo - 1) / 7) * 7), t),
        }}
      />
    ),
    recent: show("recent") && (
      // the card opens History; each day row (on top of that link) still opens that day in Log food
      <section className="card relative transition hover:border-brand">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-bold">
            <Link href="/history" className="after:absolute after:inset-0 after:rounded-[inherit] after:content-['']">Recent days</Link>
          </h2>
          <span className="text-xs text-muted">Tap a day to view or edit it · tap the card for History</span>
        </div>
        <DayList profile={p} stats={stats.filter((s) => s.date <= t)} limit={5} />
        <SeeAll href="/history">Full history</SeeAll>
      </section>
    ),
    weekly: show("weekly") && (
      // the whole card opens History → Weeks
      <Link href="/history?view=weeks" className="card block overflow-x-auto transition hover:border-brand">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-bold">Weekly summary</h2>
          <span className="text-xs text-muted">Small numbers = change from the week before · intake: <span className="text-good">green</span> {fmt(p.kcal_floor)}–{fmt(p.kcal_target)}, <span className="text-warn">amber</span> under, <span className="text-bad">red</span> over</span>
        </div>
        <WeeklyTable weeks={weeks} today={t} limit={5} kcalTarget={p.kcal_target} kcalFloor={p.kcal_floor} />
        <div className="mt-3 flex justify-end">
          <span className="text-sm font-semibold text-brand">{weeks.length > 5 ? `All ${weeks.length} weeks` : "Weeks in History"} →</span>
        </div>
      </Link>
    ),
  };
  const blocks = BLOCKS.map((b) => ({ key: b.key, node: cards[b.key] }));

  return (
    <>
      <PageHeader
        title={`Hi ${p.name ?? "there"}`}
        subtitle={`${new Date(t + "T12:00:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}`}
        actions={
          <>
            <Link href="/?arrange=1" className="btn btn-ghost" title="Change the order of the dashboard cards"><ArrowUpDown size={16} /> Rearrange</Link>
            <a href="/api/export" className="btn btn-ghost"><Download size={16} /> Export</a>
            <Link href="/log" className="btn"><Plus size={16} /> Log food</Link>
          </>
        }
      />

      <div className="space-y-5">
        <DashboardBlocks key={`${arranging}:${p.section_order}`} blocks={blocks} saved={p.section_order} arranging={arranging} />
        <p className="text-center text-xs text-muted">
          Burn = BMR (Mifflin-St Jeor) × {p.activity_factor} + watch kcal for steps above {fmt(p.base_steps ?? 3000)} · 7,700 kcal ≈ 1 kg of fat
        </p>
      </div>
    </>
  );
}

function shortDate(iso: string) {
  return new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** "See all" link at the bottom of a dashboard card. */
function SeeAll({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <div className="relative z-10 mt-3 flex justify-end">
      <Link href={href} className="text-sm font-semibold text-brand hover:underline">
        {children} →
      </Link>
    </div>
  );
}
