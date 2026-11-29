"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  GraduationCap,
  LayoutDashboard,
  Users,
  CalendarCheck,
  Wallet,
  ChartNoAxesColumn,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Students", href: "/dashboard/students", icon: Users },
  { name: "Attendance", href: "/dashboard/attendance", icon: CalendarCheck },
  { name: "Fees", href: "/dashboard/fees", icon: Wallet },
  { name: "Notice", href: "/dashboard/notices", icon: ChartNoAxesColumn },
  { name: "Settings", href: "/dashboard/settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  function isActive(href) {
    if (href === "/dashboard") return pathname === href;
    return pathname === href || pathname.startsWith(href + "/");
  }

  const sidebarContent = (
    <div className="flex h-full flex-col text-white">
      {/* Brand */}
      <Link
        href="/dashboard"
        onClick={() => setMobileOpen(false)}
        className="flex items-center gap-3 border-b border-white/10 px-6 py-7"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-300 to-blue-500 shadow-lg shadow-blue-950/30">
          <GraduationCap size={29} className="text-white" />
        </div>

        <div>
          <h1 className="text-xl font-extrabold tracking-tight">
            TuitionPro
          </h1>
          <p className="mt-0.5 text-xs text-blue-100/75">
            Learn · Practice · Grow
          </p>
        </div>
      </Link>

      {/* Navigation */}
      <div className="px-4 pt-7">
        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-200/60">
          Workspace
        </p>

        <nav className="space-y-2">
          {navigation.map(({ name, href, icon: Icon }) => {
            const active = isActive(href);

            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className={`group flex items-center justify-between rounded-2xl px-4 py-3.5 text-sm font-medium transition-all duration-200 ${
                  active
                    ? "bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-lg shadow-blue-950/20"
                    : "text-blue-100/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon size={19} strokeWidth={active ? 2.4 : 1.9} />
                  {name}
                </span>

                {active && <ChevronRight size={16} />}
              </Link>
            );
          })}
        </nav>
      </div>


      <div className="flex-1" />

      {/* Account */}
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3 rounded-2xl bg-white/[0.07] p-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-400 to-blue-400 text-sm font-bold">
            A
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">Tuition Admin</p>
            <p className="mt-0.5 text-xs text-blue-100/60">
              Administrator
            </p>
          </div>
        </div>

        <Link
          href="/login"
          className="mt-3 flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-blue-100/75 transition hover:bg-white/10 hover:text-white"
        >
          <LogOut size={18} />
          Back to Login
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile header */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-[68px] items-center justify-between border-b border-indigo-100 bg-white/90 px-4 backdrop-blur-xl lg:hidden">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-500 text-white">
            <GraduationCap size={22} />
          </div>
          <span className="font-extrabold text-slate-800">TuitionPro</span>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
          className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-700 shadow-sm"
        >
          {mobileOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </header>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 overflow-y-auto bg-gradient-to-b from-[#172554] via-[#1e3a8a] to-[#263b91] shadow-xl shadow-indigo-950/10 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation overlay"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
          />

          <aside className="absolute inset-y-0 left-0 w-[290px] overflow-y-auto bg-gradient-to-b from-[#172554] via-[#1e3a8a] to-[#263b91] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}