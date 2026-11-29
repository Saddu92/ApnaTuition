
"use client";

import {
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";

import Link from "next/link";

import {
  ArrowLeft,
  CalendarDays,
  Search,
  RefreshCw,
  Wallet,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Layers,
  Zap,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

import FeeStats from "../components/FeeStats";
import FeeTable from "../components/FeeTable";
import RecordPaymentModal from "../components/RecordPaymentModal";

const supabase = createClient();

function getCurrentMonth() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find(
    (part) => part.type === "year"
  )?.value;

  const month = parts.find(
    (part) => part.type === "month"
  )?.value;

  return `${year}-${month}`;
}

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

export default function FeesPage() {
  const [view, setView] = useState("overall");
  const [month, setMonth] = useState("");

  const [students, setStudents] = useState([]);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedStudent, setSelectedStudent] =
    useState(null);

  const latestRequest = useRef(0);

  // Set current month after mounting
  useEffect(() => {
    setMonth(getCurrentMonth());
  }, []);

  // Generate recurring fees and fetch student balances
  const fetchFees = useCallback(async () => {
    if (view === "monthly" && !month) return;

    const requestId = ++latestRequest.current;

    setLoading(true);
    setError("");

    try {
      // Step 1: Automatically generate missing cycles
      const {
        error: generationError,
      } = await supabase.rpc(
        "generate_recurring_fees"
      );

      if (generationError) {
        throw generationError;
      }

      // Step 2: Fetch overall or monthly summary
      const { data, error: summaryError } =
        await supabase.rpc(
          "get_student_fee_overview",
          {
            p_billing_month:
              view === "monthly"
                ? `${month}-01`
                : null,
          }
        );

      if (summaryError) {
        throw summaryError;
      }

      // Ignore outdated responses
      if (requestId !== latestRequest.current) {
        return;
      }

      setStudents(data || []);

    } catch (err) {
      if (requestId !== latestRequest.current) {
        return;
      }

      console.error("Fetch fees error:", err);

      setStudents([]);

      setError(
        err.message || "Failed to load fee records."
      );

    } finally {
      if (requestId === latestRequest.current) {
        setLoading(false);
      }
    }
  }, [view, month]);

  // Automatically fetch when view or month changes
  useEffect(() => {
    fetchFees();

    return () => {
      latestRequest.current += 1;
    };
  }, [fetchFees]);

  // Refresh when the teacher returns to the page
  useEffect(() => {
    function handleVisibilityChange() {
      if (
        document.visibilityState === "visible" &&
        !selectedStudent
      ) {
        fetchFees();
      }
    }

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [fetchFees, selectedStudent]);

  // Switch between overall and monthly views
  function changeView(nextView) {
    if (nextView === view) return;

    setView(nextView);
    setFilter("all");
    setSuccess("");
  }

  // Open payment modal
  function handleRecordPayment(student) {
    setSelectedStudent({
      ...student,

      // Only preselect a month in monthly view
      fee_charge_id:
        view === "monthly"
          ? student.fee_charge_id
          : null,
    });
  }

  // Refresh after recording payment
  async function handlePaymentSuccess(payment) {
    setSelectedStudent(null);

    setSuccess(
      `Payment of ${formatCurrency(
        payment.amount_paid
      )} recorded successfully for ${
        payment.student_name
      }.`
    );

    await fetchFees();
  }

  // Close modal and refresh records
  function handleModalClose() {
    setSelectedStudent(null);
    fetchFees();
  }

  // Search and filtering
  const filteredStudents = students.filter(
    (student) => {
      const query = search.trim().toLowerCase();

      const matchesSearch =
        String(student.full_name || "")
          .toLowerCase()
          .includes(query) ||
        String(student.standard || "")
          .toLowerCase()
          .includes(query);

     

    const matchesFilter =
  filter === "all" ||
  (
    filter === "pending" &&
    Number(student.all_pending_amount) > 0
  ) ||
  (
    filter === "paid" &&
    Number(student.all_pending_amount) === 0 &&
    Boolean(student.fee_charge_id)
  );
      return matchesSearch && matchesFilter;
    }
  );

  // Dashboard totals
  const totalGenerated = students.reduce(
    (sum, student) =>
      sum + Number(student.total_fee || 0),
    0
  );

  const totalCollected = students.reduce(
    (sum, student) =>
      sum + Number(student.total_paid || 0),
    0
  );

  const totalOutstanding = students.reduce(
    (sum, student) =>
      sum + Number(student.pending_amount || 0),
    0
  );

  const collectionPercentage =
    totalGenerated > 0
      ? Math.min(
          100,
          (totalCollected / totalGenerated) * 100
        )
      : 0;

  const filters = [
  { label: "All Students", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Paid", value: "paid" },
];

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">

        {/* Back button */}

        <Link
          href="/dashboard"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-blue-600"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        {/* Page header */}

        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">

          <div className="flex items-center gap-4">

            <div className="rounded-2xl bg-blue-100 p-4 text-blue-600">
              <Wallet size={28} />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Fee Management
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Manage student fees and recurring billing.
              </p>
            </div>

          </div>

          {/* Refresh button */}

          <button
            type="button"
            onClick={fetchFees}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 shadow-sm hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw
              size={18}
              className={loading ? "animate-spin" : ""}
            />

            {loading ? "Refreshing..." : "Refresh Fees"}
          </button>

        </div>

        {/* Automatic billing information */}

        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50 p-4">

          <div className="rounded-xl bg-blue-100 p-2 text-blue-600">
            <Zap size={20} />
          </div>

          <div>
            <p className="font-semibold text-blue-900">
              Automatic Fee Billing
            </p>

            <p className="mt-1 text-sm text-blue-700">
              Fees are generated automatically when
              this page loads, based on each student's
              joining date. Upcoming fees become due
              after their individual billing period ends.
            </p>
          </div>

        </div>

        {/* View selector */}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">

            <button
              type="button"
              onClick={() => changeView("overall")}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                view === "overall"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Layers size={17} />
              Overall Fees
            </button>

            <button
              type="button"
              onClick={() => changeView("monthly")}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                view === "monthly"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <CalendarDays size={17} />
              Monthly View
            </button>

          </div>

          {/* Month selector */}

          {view === "monthly" && (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3">

              <CalendarDays
                size={18}
                className="text-slate-500"
              />

              <input
                type="month"
                value={month}
                max={getCurrentMonth()}
                aria-label="Select billing month"
                onChange={(event) => {
                  if (event.target.value) {
                    setMonth(event.target.value);
                    setSuccess("");
                  }
                }}
                className="w-full bg-transparent text-sm font-medium text-slate-700 outline-none"
              />

            </div>
          )}

        </div>

        {/* Error message */}

        {error && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <AlertCircle
              size={20}
              className="shrink-0"
            />

            {error}
          </div>
        )}

        {/* Success message */}

        {success && (
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">

            <CheckCircle2
              size={20}
              className="shrink-0"
            />

            {success}

          </div>
        )}

        {loading ? (

          /* Loading state */

          <div className="flex min-h-[350px] flex-col items-center justify-center">

            <Loader2
              size={36}
              className="animate-spin text-blue-600"
            />

            <p className="mt-4 font-semibold text-slate-700">
              Loading fee records...
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Synchronizing billing cycles
            </p>

          </div>

        ) : error ? (

          /* Error state */

          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-10 text-center">

            <AlertCircle
              size={36}
              className="mx-auto text-red-500"
            />

            <h3 className="mt-4 font-bold text-slate-900">
              Unable to load fee records
            </h3>

            <button
              type="button"
              onClick={fetchFees}
              className="mt-5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white"
            >
              Try Again
            </button>

          </div>

        ) : (

          <>

            {/* Summary cards */}

            <section className="mt-8">
              <FeeStats
                students={students}
                view={view}
              />
            </section>

            {/* Collection progress */}

            <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

              <div className="flex items-center justify-between gap-3">

                <div>
                  <h2 className="font-semibold text-slate-900">
                    {view === "overall"
                      ? "Overall Collection Progress"
                      : "Monthly Collection Progress"}
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Payments against generated billing cycles
                  </p>
                </div>

                <span className="text-2xl font-bold text-emerald-600">
                  {collectionPercentage.toFixed(1)}%
                </span>

              </div>

              <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">

                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all duration-500"
                  style={{
                    width: `${collectionPercentage}%`,
                  }}
                />

              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">

                <div>
                  <p className="text-xs text-slate-500">
                    Total Generated
                  </p>

                  <p className="mt-1 font-bold text-slate-900">
                    {formatCurrency(totalGenerated)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Total Collected
                  </p>

                  <p className="mt-1 font-bold text-emerald-600">
                    {formatCurrency(totalCollected)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Outstanding
                  </p>

                  <p className="mt-1 font-bold text-orange-600">
                    {formatCurrency(totalOutstanding)}
                  </p>
                </div>

              </div>

            </section>

            {/* Student fee records */}

            <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

              <div className="border-b border-slate-200 p-5">

                <h2 className="text-lg font-bold text-slate-900">
                  Student Fee Records
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {view === "overall"
                    ? "View accumulated balances across all billing months."
                    : "View payments allocated to the selected billing month."}
                </p>

                {/* Search */}

                <div className="mt-5 flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3">

                  <Search
                    size={18}
                    className="text-slate-400"
                  />

                  <input
                    type="text"
                    placeholder="Search by student name or standard..."
                    value={search}
                    onChange={(event) =>
                      setSearch(event.target.value)
                    }
                    className="w-full bg-transparent text-sm text-slate-700 outline-none"
                  />

                </div>

                {/* Filters */}

                <div className="mt-4 flex flex-wrap gap-2">

                  {filters.map((item) => (
                    <button
                      type="button"
                      key={item.value}
                      onClick={() =>
                        setFilter(item.value)
                      }
                      className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                        filter === item.value
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}

                </div>

              </div>

              {/* Fee table */}

              <FeeTable
                students={filteredStudents}
                onRecordPayment={handleRecordPayment}
                view={view}
              />

              {/* Footer */}

              <div className="border-t border-slate-200 px-5 py-4 text-sm text-slate-500">
                Showing {filteredStudents.length} of{" "}
                {students.length} students
              </div>

            </section>

          </>

        )}

      </div>

      {/* Multi-month payment modal */}

      {selectedStudent && (
        <RecordPaymentModal
          key={selectedStudent.student_id}
          student={selectedStudent}
          onClose={handleModalClose}
          onSuccess={handlePaymentSuccess}
        />
      )}

    </main>
  );
}
