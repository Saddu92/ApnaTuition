"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import RecordPaymentModal from "../components/RecordPaymentModal.js";

import {
  ArrowLeft,
  CalendarDays,
  Plus,
  Search,
  RefreshCw,
  Wallet,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

import FeeStats from "../components/FeeStats";
import FeeTable from "../components/FeeTable";

const supabase = createClient();

function getCurrentMonth() {
  const date = new Date();

  return `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}`;
}

export default function FeesPage() {
  const [month, setMonth] = useState(getCurrentMonth);
  const [students, setStudents] = useState([]);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedStudent, setSelectedStudent] =
  useState(null);

  // Fetch monthly fee records
  const fetchFees = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data, error } = await supabase.rpc(
        "get_monthly_fee_summary",
        {
          p_billing_month: `${month}-01`,
        }
      );

      if (error) throw error;

      setStudents(data || []);
    } catch (error) {
      console.error("Fetch fees error:", error);
      setStudents([]);
      setError(
        error.message || "Failed to load fee records."
      );
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    setSuccess("");
    fetchFees();
  }, [fetchFees]);

  // Generate monthly fees
  async function generateFees() {
    const confirmed = window.confirm(
      `Generate monthly fees for ${month}? Existing charges will not be duplicated.`
    );

    if (!confirmed) return;

    setGenerating(true);
    setError("");
    setSuccess("");

    try {
      const { data, error } = await supabase.rpc(
        "generate_monthly_fees",
        {
          p_billing_month: `${month}-01`,
        }
      );

      if (error) throw error;

      if (Number(data) === 0) {
        setSuccess(
          "No new charges created. Eligible fees may already exist."
        );
      } else {
        setSuccess(
          `Successfully generated ${data} fee charges.`
        );
      }

      await fetchFees();
    } catch (error) {
      console.error("Generate fees error:", error);

      setError(
        error.message || "Failed to generate monthly fees."
      );
    } finally {
      setGenerating(false);
    }
  }

  // Payment modal will be implemented in the next step
  function handleRecordPayment(student) {
  setSelectedStudent(student);
}
async function handlePaymentSuccess(payment) {
  setSelectedStudent(null);

  setSuccess(
    `Payment of ₹${Number(
      payment.amount_paid
    ).toLocaleString("en-IN")} recorded successfully for ${
      payment.student_name
    }.`
  );

  await fetchFees();
}
  // Search and status filtering
  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      student.full_name
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      String(student.standard || "")
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesFilter =
      filter === "all" ||
      student.payment_status === filter;

    return matchesSearch && matchesFilter;
  });

  const notGenerated = students.filter(
    (student) =>
      student.payment_status === "not_generated" &&
      Number(student.monthly_fee) > 0
  ).length;

  const totalGenerated = students
    .filter((student) => student.fee_charge_id)
    .reduce(
      (sum, student) =>
        sum + Number(student.monthly_fee || 0),
      0
    );

  const totalCollected = students.reduce(
    (sum, student) =>
      sum + Number(student.total_paid || 0),
    0
  );

  const collectionPercentage =
    totalGenerated > 0
      ? Math.min(
          100,
          Math.round(
            (totalCollected / totalGenerated) * 100
          )
        )
      : 0;

  const filters = [
    { label: "All Students", value: "all" },
    { label: "Paid", value: "paid" },
    { label: "Partial", value: "partial" },
    { label: "Unpaid", value: "unpaid" },
    { label: "Not Generated", value: "not_generated" },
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
                Manage student fees, payments and outstanding balances.
              </p>
            </div>
          </div>

          {/* Header actions */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3">
              <CalendarDays
                size={18}
                className="text-slate-500"
              />

              <input
                type="month"
                value={month}
                disabled={loading || generating}
                onChange={(event) => {
                  if (event.target.value) {
                    setMonth(event.target.value);
                  }
                }}
                className="bg-transparent text-sm font-medium text-slate-700 outline-none"
              />
            </div>

            <button
              onClick={fetchFees}
              disabled={loading || generating}
              className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-100 disabled:opacity-50"
              aria-label="Refresh fees"
            >
              <RefreshCw
                size={19}
                className={loading ? "animate-spin" : ""}
              />
            </button>

            <button
              onClick={generateFees}
              disabled={generating || loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
            >
              {generating ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Plus size={18} />
              )}

              {generating ? "Generating..." : "Generate Fees"}
            </button>
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div className="mt-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={20} />
            {error}
          </div>
        )}

        {/* Success message */}
        {success && (
          <div className="mt-6 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            <CheckCircle2 size={20} />
            {success}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-[350px] items-center justify-center">
            <Loader2
              size={32}
              className="animate-spin text-blue-600"
            />
          </div>
        ) : (
          <>
            {/* Summary cards */}
            <section className="mt-8">
              <FeeStats students={students} />
            </section>

            {/* Collection progress */}
            <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-slate-900">
                    Monthly Collection Progress
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Payments against generated monthly fees
                  </p>
                </div>

                <span className="text-2xl font-bold text-emerald-600">
                  {collectionPercentage}%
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
            </section>

            {/* Fee generation notice */}
            {notGenerated > 0 && (
              <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center">
                <AlertCircle
                  size={22}
                  className="shrink-0 text-amber-600"
                />

                <div>
                  <p className="font-semibold text-amber-800">
                    Monthly fees not generated
                  </p>

                  <p className="mt-1 text-sm text-amber-700">
                    {notGenerated} student(s) do not have fee
                    charges for the selected month. Click
                    Generate Fees to create them.
                  </p>
                </div>
              </div>
            )}

            {/* Student fee records */}
            <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 p-5">
                <h2 className="text-lg font-bold text-slate-900">
                  Student Fee Records
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  View and manage individual student payments.
                </p>

                {/* Search */}
                <div className="mt-5 flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3">
                  <Search size={18} className="text-slate-400" />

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
                      key={item.value}
                      onClick={() => setFilter(item.value)}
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

              <FeeTable
  students={filteredStudents}
  onRecordPayment={handleRecordPayment}
  billingMonth={`${month}-01`}
/>

              <div className="border-t border-slate-200 px-5 py-4 text-sm text-slate-500">
                Showing {filteredStudents.length} of{" "}
                {students.length} students
              </div>
            </section>
          </>
        )}
      </div>

      {selectedStudent && (
  <RecordPaymentModal
    key={selectedStudent.fee_charge_id}
    student={selectedStudent}
    onClose={() => setSelectedStudent(null)}
    onSuccess={handlePaymentSuccess}
  />
)}
    </main>
  );
}