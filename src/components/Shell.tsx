"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays, CalendarHeart, Dumbbell, LayoutDashboard, Moon, Menu, PlusCircle, Settings,
  UtensilsCrossed, X, type LucideIcon,
} from "lucide-react";
import { HIDE_COLLAPSED, Logo } from "./Logo";
import { SIDEBAR_KEY, ThemeToggle } from "./ThemeToggle";

// Desktop only: when <html data-sidebar="collapsed">, the sidebar shrinks to an icon rail. The variant is written out
// in full in each class name (not built from a variable) so Tailwind can find it.

/**
 * The logo at the top of the desktop sidebar: clicking it collapses the sidebar to an icon rail or opens it again
 * (the mark spins as it goes). Remembered in localStorage and restored before first paint.
 */
function LogoToggle() {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => setCollapsed(document.documentElement.dataset.sidebar === "collapsed"), []);
  function toggle() {
    const next = !collapsed;
    setCollapsed(next);
    if (next) document.documentElement.dataset.sidebar = "collapsed";
    else delete document.documentElement.dataset.sidebar;
    try {
      if (next) localStorage.setItem(SIDEBAR_KEY, "collapsed");
      else localStorage.removeItem(SIDEBAR_KEY);
    } catch {}
  }
  return (
    <button
      onClick={toggle}
      title={collapsed ? "Open menu" : "Collapse menu"}
      aria-label={collapsed ? "Open menu" : "Collapse menu"}
      aria-expanded={!collapsed}
      // full width like the menu items, so the mark sits centred above the icons when collapsed; the ring only shows
      // for keyboard focus, not after a click
      className="flex w-full items-center rounded-xl px-2 py-1 transition outline-none hover:bg-sidebar-line focus-visible:ring-2 focus-visible:ring-sidebar-accent md:[html[data-sidebar=collapsed]_&]:justify-center md:[html[data-sidebar=collapsed]_&]:px-0"
    >
      <Logo collapsible />
    </button>
  );
}
import { TABS, type TabKey } from "@/lib/tabs";

const ICONS: Record<TabKey, LucideIcon> = {
  dashboard: LayoutDashboard,
  log: PlusCircle,
  history: CalendarDays,
  strength: Dumbbell,
  events: CalendarHeart,
  ramadan: Moon,
  foods: UtensilsCrossed,
  settings: Settings,
};

/** The menu links, minus the tabs switched off in Settings. */
export function NavLinks({ hidden }: { hidden: string[] }) {
  const path = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      <p className={`px-3 pb-1 text-[11px] font-semibold tracking-wider text-sidebar-text/60 uppercase ${HIDE_COLLAPSED}`}>Menu</p>
      {TABS.filter((t) => !hidden.includes(t.key)).map(({ key, href, label }) => {
        const Icon = ICONS[key];
        const active = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            title={label}
            className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition md:[html[data-sidebar=collapsed]_&]:justify-center ${
              active ? "bg-sidebar-active text-sidebar-strong shadow-sm" : "hover:bg-sidebar-line hover:text-sidebar-strong"
            }`}
          >
            <Icon size={18} strokeWidth={2} className={`shrink-0 ${active ? "" : "text-sidebar-text/80 group-hover:text-sidebar-strong"}`} />
            <span className={HIDE_COLLAPSED}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/** `desktop`: the logo collapses/opens the sidebar; in the phone drawer it links home instead. */
function Sidebar({ nav, desktop = false }: { nav: React.ReactNode; desktop?: boolean }) {
  return (
    <div className={`flex h-full flex-col gap-6 bg-sidebar px-4 py-5 text-sidebar-text md:[html[data-sidebar=collapsed]_&]:px-2.5`}>
      {desktop ? (
        <LogoToggle />
      ) : (
        <Link href="/" className="px-2">
          <Logo />
        </Link>
      )}
      {nav}
      <div className="mt-auto space-y-3">
        <p className={`px-2 text-[11px] text-sidebar-text/50 ${HIDE_COLLAPSED}`}>Local · private · runs on this laptop</p>
      </div>
    </div>
  );
}

export function Shell({ children, nav }: { children: React.ReactNode; nav: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);

  return (
    <div className="min-h-screen">
      {/* desktop sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-sidebar-line transition-[width] duration-300 md:block [html[data-sidebar=collapsed]_&]:w-[72px]`}>
        <Sidebar nav={nav} desktop />
      </aside>

      {/* mobile top bar + drawer */}
      <header className="sticky top-0 z-20 flex items-center justify-between bg-sidebar px-4 py-3 md:hidden">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle compact />
          <button aria-label="Open menu" className="rounded-lg p-2 text-sidebar-strong hover:bg-sidebar-line" onClick={() => setOpen(true)}>
            <Menu size={22} />
          </button>
        </div>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          {/* close the drawer on any link tap, even to the page you are already on */}
          <aside className="absolute inset-y-0 left-0 w-72 shadow-2xl" onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
            <button
              aria-label="Close menu"
              className="absolute top-4 right-3 z-10 rounded-lg p-2 text-sidebar-strong hover:bg-sidebar-line"
              onClick={() => setOpen(false)}
            >
              <X size={20} />
            </button>
            <Sidebar nav={nav} />
          </aside>
        </div>
      )}

      <div className={`transition-[padding] duration-300 md:pl-64 md:[html[data-sidebar=collapsed]_&]:pl-[72px]`}>
        <main className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
