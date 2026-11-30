import { Suspense } from "react";
import Sidebar from "./components/sidebar";

export default function DashboardLayout({ children }) {
  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      <Suspense fallback={null}>
        <Sidebar />
      </Suspense>

      <main className="min-h-screen pt-[68px] lg:pl-72 lg:pt-0">
        <div className="ui-enter mx-auto w-full max-w-[1800px] p-4 sm:p-6 lg:p-8">
          <div className="mb-3 flex justify-end">
            <span className="text-[11px] font-medium tracking-wide text-slate-400">Made by MS</span>
          </div>
          <Suspense fallback={<p role="status" className="text-sm text-slate-600">Loading dashboard…</p>}>
            {children}
          </Suspense>
        </div>
      </main>
    </div>
  );
}
