"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, CalendarDays, Layers, Loader2, RefreshCw, Search, Wallet } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import FeeStats from "../components/FeeStats";
import FeeTable from "../components/FeeTable";
import RecordPaymentModal from "../components/RecordPaymentModal";
import { useToast } from "@/app/components/ToastProvider";

const supabase = createClient();
const views = [
  { value: "overall", label: "Overall", icon: Layers },
  { value: "monthly", label: "By month", icon: CalendarDays },
];
const filters = [
  { value: "all", label: "All students" },
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
];

function getCurrentMonth() {
  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  return [parts.find((part) => part.type === "year").value, parts.find((part) => part.type === "month").value].join("-");
}

export default function FeesPage() {
  const [view, setView] = useState("overall");
  const [month, setMonth] = useState(getCurrentMonth);
  const [result, setResult] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const notifyToast = useToast();
  const latestRequest = useRef(0);

  const billingMonth = view === "monthly" ? month + "-01" : null;
  const currentResult = result?.billingMonth === billingMonth ? result : null;
  const students = currentResult?.students;
  const error = currentResult?.error;
  const loading = refreshing || !currentResult;

  const fetchFees = useCallback(async ({ notify = false } = {}) => {
    const requestId = ++latestRequest.current;

    try {
      const { error: generationError } = await supabase.rpc("generate_recurring_fees");
      if (generationError) throw generationError;

      const { data, error: summaryError } = await supabase.rpc("get_student_fee_overview", {
        p_billing_month: billingMonth,
      });
      if (summaryError) throw summaryError;
      if (requestId !== latestRequest.current) return;

      setResult({ billingMonth, students: data || [], error: "" });
      if (notify) notifyToast("Fee records are up to date.");
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      console.error("Unable to load fee records", err);
      const message = "Unable to load fee records. Please try again.";
      setResult((previous) => ({
        billingMonth,
        students: previous?.billingMonth === billingMonth ? previous.students : undefined,
        error: message,
      }));
      notifyToast(message, true);
    } finally {
      if (requestId === latestRequest.current) setRefreshing(false);
    }
  }, [billingMonth, notifyToast]);

  const refreshFees = useCallback((options) => {
    setRefreshing(true);
    return fetchFees(options);
  }, [fetchFees]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) fetchFees();
    });
    return () => {
      cancelled = true;
      latestRequest.current += 1;
    };
  }, [fetchFees]);

  useEffect(() => {
    function refreshOnReturn() {
      if (document.visibilityState === "visible" && !selectedStudent) refreshFees();
    }
    document.addEventListener("visibilitychange", refreshOnReturn);
    return () => document.removeEventListener("visibilitychange", refreshOnReturn);
  }, [refreshFees, selectedStudent]);

  function handlePaymentSuccess() {
    setSelectedStudent(null);
    refreshFees();
  }

  const query = search.trim().toLowerCase();
  const filteredStudents = students?.filter((student) => {
    const matchesSearch = [student.full_name, student.standard].some((value) =>
      String(value ?? "").toLowerCase().includes(query)
    );
    const balance = Number(student.all_pending_amount);
    return matchesSearch && (
      filter === "all" ||
      (filter === "pending" && balance > 0) ||
      (filter === "paid" && balance === 0 && Boolean(student.fee_charge_id))
    );
  });

  return (
    <div className="mx-auto max-w-7xl space-y-5 pb-6 text-slate-900 sm:space-y-6">
      <header className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-100 via-white to-green-50 p-5 text-slate-800 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <span className="mb-4 inline-flex rounded-2xl bg-white p-3 text-emerald-700 shadow-sm"><Wallet size={23} /></span>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Fee management</h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">Track tuition balances, record payments, and remind parents about due fees.</p>
          </div>
          <button type="button" onClick={() => refreshFees({ notify: true })} disabled={loading} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50 disabled:opacity-60">
            <RefreshCw size={16} className={loading ? "motion-safe:animate-spin" : ""} />
            {loading ? "Refreshing…" : "Refresh fees"}
          </button>
        </div>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div role="group" aria-label="Billing view" className="flex rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
          {views.map(({ value, label, icon: Icon }) => (
            <button key={value} type="button" aria-pressed={view === value} onClick={() => { setView(value); setFilter("all"); }} className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 aria-pressed:bg-indigo-600 aria-pressed:text-white">
              <Icon size={17} /> {label}
            </button>
          ))}
        </div>
        {view === "monthly" && (
          <label className="flex min-h-12 min-w-0 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm">
            <span className="shrink-0">Billing month</span>
            <input type="month" value={month} max={getCurrentMonth()} onChange={(event) => { if (event.target.value) setMonth(event.target.value); }} className="min-w-0 flex-1 rounded-lg p-1.5 text-indigo-800" />
          </label>
        )}
      </div>

      {error && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle size={18} />
          <span className="flex-1">{error}{students && " Showing the last loaded balances."}</span>
          <button type="button" disabled={loading} onClick={() => refreshFees({ notify: true })} className="min-h-11 rounded-xl bg-white px-3 font-semibold shadow-sm disabled:opacity-50">Try again</button>
        </div>
      )}

      {students ? (
        <>
          <FeeStats students={students} view={view} />
          <section aria-labelledby="fee-records-title" className="overflow-hidden rounded-3xl border border-emerald-100/70 bg-gradient-to-br from-white via-white to-emerald-50/60 shadow-sm">
            <div className="space-y-4 border-b border-slate-200 p-4 sm:p-6">
              <div>
                <h2 id="fee-records-title" className="text-xl font-bold tracking-tight">Student fee records</h2>
                <p className="mt-1 text-sm text-slate-600">{filteredStudents.length} of {students.length} students</p>
              </div>
              <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                <div className="flex min-h-12 flex-1 items-center gap-2 rounded-xl border border-slate-200 px-3 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100 xl:max-w-sm">
                  <Search size={18} className="shrink-0 text-slate-500" />
                  <input type="search" aria-label="Search by student name or standard" placeholder="Search name or standard" value={search} onChange={(event) => setSearch(event.target.value)} className="w-full min-w-0 bg-transparent py-2 outline-none" />
                </div>
                <div role="group" aria-label="Payment status" className="flex flex-wrap gap-2">
                  {filters.map(({ value, label }) => (
                    <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)} className="min-h-11 rounded-xl bg-slate-100 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 aria-pressed:bg-indigo-100 aria-pressed:text-indigo-800">{label}</button>
                  ))}
                </div>
              </div>
            </div>
            <FeeTable students={filteredStudents} view={view} onRecordPayment={(student) => setSelectedStudent({ ...student, fee_charge_id: billingMonth ? student.fee_charge_id : null })} />
            {!filteredStudents.length && (search || filter !== "all") && (
              <button type="button" onClick={() => { setSearch(""); setFilter("all"); }} className="mx-auto mb-5 block min-h-11 rounded-xl bg-indigo-50 px-4 text-sm font-semibold text-indigo-700">Clear filters</button>
            )}
          </section>
        </>
      ) : !error && (
        <div role="status" className="flex min-h-48 items-center justify-center gap-3 rounded-3xl border border-slate-200 bg-white text-sm font-medium text-slate-700">
          <Loader2 size={20} className="text-indigo-600 motion-safe:animate-spin" /> Loading fee records…
        </div>
      )}

      {selectedStudent && <RecordPaymentModal student={selectedStudent} onClose={() => setSelectedStudent(null)} onSuccess={handlePaymentSuccess} />}
    </div>
  );
}
