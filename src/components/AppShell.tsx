"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarDays,
  ChevronLeft,
  KanbanSquare,
  LayoutDashboard,
  LogOut,
  Menu,
  Send,
  ShieldCheck,
  UserPlus,
  Users,
  X,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { SessionUser } from "@/lib/types";
import { ROLE_BADGE, ROLE_LABELS } from "@/lib/constants";
import { formatJalali } from "@/lib/jalali";
import { apiGet } from "@/lib/api";
import { Avatar, cn } from "./ui";

type NavItem = { href: string; label: string; icon: LucideIcon; permission: string; exact?: boolean };

const NAV: { section: string; items: NavItem[] }[] = [
  {
    section: "فروش و مشتریان",
    items: [
      { href: "/dashboard", label: "داشبورد فروش", icon: LayoutDashboard, permission: "dashboard:view" },
      { href: "/customers", label: "مشتریان", icon: Users, permission: "customers:view" },
      { href: "/leads", label: "لیدها", icon: UserPlus, permission: "leads:view" },
      { href: "/pipeline", label: "پایپ‌لاین فروش", icon: KanbanSquare, permission: "pipeline:view" },
      { href: "/tasks", label: "تقویم و تسک‌ها", icon: CalendarDays, permission: "tasks:view" },
    ],
  },
  {
    section: "ارتباطات",
    items: [
      { href: "/campaigns", label: "کمپین پیامک و ایمیل", icon: Send, permission: "campaigns:view" },
    ],
  },
  {
    section: "مدیریت",
    items: [{ href: "/team", label: "تیم فروش", icon: ShieldCheck, permission: "users:view" }],
  },
];

const TITLES: Record<string, string> = {
  "/dashboard": "داشبورد فروش",
  "/customers": "مشتریان",
  "/leads": "مدیریت لیدها",
  "/pipeline": "پایپ‌لاین فروش",
  "/tasks": "تقویم و تسک‌ها",
  "/campaigns": "کمپین‌های ارتباطی",
  "/team": "تیم فروش",
};

const SessionContext = createContext<{ user: SessionUser; permissions: string[] } | null>(null);

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside AppShell");
  return ctx;
}


export function AppShell({
  user,
  permissions,
  children,
}: {
  user: SessionUser;
  permissions: string[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [today, setToday] = useState("");
  const [health, setHealth] = useState<{ redis: string; queue: string } | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => setMobileOpen(false), [pathname]);

  useEffect(() => {
    setToday(formatJalali(new Date(), { weekday: true }));
    apiGet<{ redis: string; queue: string }>("/api/health")
      .then((h) => setHealth({ redis: h.redis, queue: h.queue }))
      .catch(() => setHealth(null));
  }, []);

  const can = (p: string) => permissions.includes(p);
  const title =
    TITLES[pathname] ||
    (pathname.startsWith("/customers/") ? "پرونده مشتری" : "رهبر CRM");

  async function logout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  const sidebar = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center gap-3 px-5 pb-5 pt-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-lg font-black text-white shadow-lg shadow-brand-600/30">
          ر
        </div>
        <div className="leading-tight">
          <p className="text-[15px] font-extrabold text-slate-900">رهبر CRM</p>
          <p className="mt-0.5 text-[10px] font-medium text-slate-400">مدیریت هوشمند فروش</p>
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {NAV.map((group) => {
          const items = group.items.filter((i) => can(i.permission));
          if (!items.length) return null;
          return (
            <div key={group.section}>
              <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                {group.section}
              </p>
              <div className="space-y-1">
                {items.map((item) => {
                  const active = pathname === item.href || pathname.startsWith(item.href + "/");
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn("nav-link", active && "nav-link-active")}
                    >
                      <Icon className={cn("h-[18px] w-[18px]", active ? "text-brand-600" : "text-slate-400")} />
                      <span className="flex-1">{item.label}</span>
                      {active ? <ChevronLeft className="h-4 w-4 text-brand-400" /> : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="mx-3 mb-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
        <div className="flex items-center gap-2 text-[11px] text-slate-600">
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              health?.redis === "connected" ? "bg-emerald-500" : "bg-amber-400",
            )}
          />
          <span className="font-medium">
            {health ? (health.redis === "connected" ? "Redis متصل" : "حالت جایگزین حافظه") : "بررسی وضعیت..."}
          </span>
        </div>
        <div className="mt-1.5 flex items-center gap-2 text-[10px] text-slate-400">
          <Zap className="h-3 w-3" />
          صف ارسال: {health ? (health.queue === "redis" ? "BullMQ" : "درون‌فرآیندی") : "—"}
        </div>
      </div>

      <div className="border-t border-slate-100 p-3">
        <div className="flex items-center gap-2.5 rounded-xl px-2 py-2">
          <Avatar name={user.name} color={user.color} size={38} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-slate-800">{user.name}</p>
            <p className="truncate text-[10px] text-slate-400">{ROLE_LABELS[user.role]}</p>
          </div>
          <button onClick={logout} disabled={loggingOut} className="icon-btn" title="خروج از حساب">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <SessionContext.Provider value={{ user, permissions }}>
      <div className="min-h-screen">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 right-0 z-30 hidden w-[276px] border-l border-slate-200/70 lg:block">
        {sidebar}
      </aside>

      {/* mobile sidebar */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 right-0 w-[280px] animate-slide-up shadow-pop">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute left-2 top-2 z-10 icon-btn"
              aria-label="بستن منو"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </div>
        </div>
      ) : null}

      <div className="lg:mr-[276px]">
        <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-[#f5f6fb]/85 backdrop-blur">
          <div className="mx-auto flex h-16 w-full max-w-[1500px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              onClick={() => setMobileOpen(true)}
              className="icon-btn lg:hidden"
              aria-label="باز کردن منو"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0 flex-1">
              <h2 className="truncate text-sm font-bold text-slate-800 sm:text-[15px]">{title}</h2>
              <p className="mt-0.5 hidden text-[11px] text-slate-400 sm:block">{today}</p>
            </div>

            <span className={cn("badge hidden sm:inline-flex", ROLE_BADGE[user.role])}>
              {ROLE_LABELS[user.role]}
            </span>

            <div className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-2 pr-1 transition hover:border-slate-300"
              >
                <Avatar name={user.name} color={user.color} size={32} />
                <span className="hidden max-w-[110px] truncate text-xs font-medium text-slate-700 sm:block">
                  {user.name}
                </span>
              </button>
              {menuOpen ? (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                  <div className="absolute left-0 top-12 z-20 w-60 animate-slide-up rounded-xl border border-slate-200 bg-white p-2 shadow-pop">
                    <div className="rounded-lg bg-slate-50 px-3 py-2.5">
                      <p className="text-xs font-semibold text-slate-800">{user.name}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500" dir="ltr">
                        {user.phone}
                      </p>
                      {user.email ? (
                        <p className="mt-0.5 truncate text-[11px] text-slate-400" dir="ltr">
                          {user.email}
                        </p>
                      ) : null}
                    </div>
                    <button
                      onClick={logout}
                      disabled={loggingOut}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      خروج از حساب
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
      </div>
    </SessionContext.Provider>
  );
}
