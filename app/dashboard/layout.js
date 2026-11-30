import { Suspense } from "react";
import Sidebar from "./components/sidebar";

export default function DashboardLayout({ children }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f5f3ff] via-[#f8faff] to-[#eaf3ff]">
      <Suspense fallback={null}>
        <Sidebar />
      </Suspense>

      <main className="min-h-screen pt-[68px] lg:pl-72 lg:pt-0">
        <div className="mx-auto w-full max-w-[1800px] p-4 sm:p-6 lg:p-8">
          <Suspense fallback={<p role="status" className="text-sm text-slate-600">Loading dashboard…</p>}>
            {children}
          </Suspense>
        </div>
      </main>
    </div>
  );
}
