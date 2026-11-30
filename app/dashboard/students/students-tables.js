"use client";

import { useFeedbackState } from "@/app/components/ToastProvider";

import { useMemo, useState, useRef } from "react";
import Link from "next/link";

import {
  Search,
  Plus,
  Users,
  Phone,
  IndianRupee,
  CalendarDays,
  GraduationCap,
  Trash2,
  RotateCcw,
  UserMinus,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

// ================= FORMAT DATE =================

function formatDate(date) {
  if (!date) return "—";

  return new Date(`${date}T00:00:00`).toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  );
}

// ================= STUDENTS TABLE =================

export default function StudentsTable({ students = [] }) {

  const [studentList, setStudentList] = useState(students);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("active");
  const [standard, setStandard] = useState("all");

  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useFeedbackState(true);
  const [success, setSuccess] = useFeedbackState();

  const submitting = useRef(false);

  // ================= AVAILABLE STANDARDS =================

  const standards = useMemo(() => {
    return [
      ...new Set(
        studentList
          .map((student) =>
            String(student.standard || "").trim()
          )
          .filter(Boolean)
      ),
    ].sort((a, b) =>
      a.localeCompare(b, undefined, {
        numeric: true,
        sensitivity: "base",
      })
    );
  }, [studentList]);

  // ================= FILTER STUDENTS =================

  const filteredStudents = useMemo(() => {

    const query = search.trim().toLowerCase();

    return studentList.filter((student) => {

      // Search filter

      const matchesSearch = [
        student.full_name,
        student.parent_name,
        student.parent_phone,
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(query)
      );

      // Status filter

      const matchesStatus =
        status === "all" ||
        (status === "active" && student.is_active) ||
        (status === "inactive" && !student.is_active);

      // Standard filter

      const studentStandard = String(
        student.standard || ""
      ).trim();

      const matchesStandard =
        standard === "all" ||
        (standard === "not-set" && !studentStandard) ||
        studentStandard === standard;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesStandard
      );

    });

  }, [studentList, search, status, standard]);

  // ================= STUDENT COUNTS =================

  const activeCount = studentList.filter(
    (student) => student.is_active
  ).length;

  const inactiveCount =
    studentList.length - activeCount;

  // ================= REMOVE / RESTORE STUDENT =================

  async function handleStudentStatus(student) {

    if (submitting.current) return;

    const isRemoving = student.is_active;

    const confirmed = window.confirm(
      isRemoving
        ? `Are you sure you want to remove ${student.full_name}?\n\nPrevious attendance and payment records will be preserved.`
        : `Do you want to restore ${student.full_name}?`
    );

    if (!confirmed) return;

    submitting.current = true;

    setProcessingId(student.id);
    setError("");
    setSuccess("");

    try {

      const supabase = createClient();

      const { data, error: updateError } = await supabase
        .from("students")
        .update({
          is_active: !student.is_active,
        })
        .eq("id", student.id)
        .eq("is_active", student.is_active)
        .select("id, is_active")
        .single();

      if (updateError) {
        throw updateError;
      }

      // Update the local student list after database success.

      setStudentList((previous) =>
        previous.map((item) =>
          item.id === student.id
            ? {
                ...item,
                is_active: data.is_active,
              }
            : item
        )
      );

      setSuccess(
        isRemoving
          ? `${student.full_name} removed successfully.`
          : `${student.full_name} restored successfully.`
      );

    } catch (err) {

      console.error("Student update error:", err);

      setError(
        err.message ||
          "Unable to update student. Please try again."
      );

    } finally {

      setProcessingId(null);
      submitting.current = false;

    }
  }

  // ================= RESET FILTERS =================

  function resetFilters() {
    setSearch("");
    setStandard("all");
    setStatus("active");
  }

  // ================= SUMMARY CARDS =================

  const stats = [
    {
      title: "Total Registered",
      value: studentList.length,
      icon: Users,
      style: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Active Students",
      value: activeCount,
      icon: Users,
      style: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Removed Students",
      value: inactiveCount,
      icon: UserMinus,
      style: "bg-rose-50 text-rose-600",
    },
  ];

  return (
    <div className="space-y-6">

      {/* ================= PAGE HEADING ================= */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>

          <p className="text-sm font-medium text-indigo-600">
            Student Management
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            All Students
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage your students and their parent details.
          </p>

        </div>

        <Link
          href="/dashboard/students/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          <Plus size={18} />
          Add Student
        </Link>

      </div>

      {/* ================= SUCCESS MESSAGE ================= */}

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          <CheckCircle2 size={20} />
          {success}
        </div>
      )}

      {/* ================= ERROR MESSAGE ================= */}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {/* ================= SUMMARY CARDS ================= */}

      <div className="grid gap-4 sm:grid-cols-3">

        {stats.map((stat) => {

          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >

              <div className="flex items-center justify-between">

                <div>

                  <p className="text-sm text-slate-500">
                    {stat.title}
                  </p>

                  <p className="mt-2 text-3xl font-bold text-slate-900">
                    {stat.value}
                  </p>

                </div>

                <div
                  className={`rounded-xl p-3 ${stat.style}`}
                >
                  <Icon size={23} />
                </div>

              </div>

            </div>
          );

        })}

      </div>

      {/* ================= SEARCH AND FILTERS ================= */}

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">

        <div className="flex flex-col gap-3 lg:flex-row">

          {/* Search input */}

          <div className="relative flex-1">

            <Search
              size={19}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              aria-label="Search students"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search by student, parent, or phone..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50"
            />

          </div>

          {/* ================= STANDARD FILTER ================= */}

          <div className="relative">

            <GraduationCap
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <select
              aria-label="Filter by standard"
              value={standard}
              onChange={(event) =>
                setStandard(event.target.value)
              }
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-8 text-sm text-slate-700 outline-none focus:border-indigo-400 lg:min-w-44"
            >

              <option value="all">
                All Standards
              </option>

              {standards.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}

              <option value="not-set">
                Standard not set
              </option>

            </select>

          </div>

          {/* ================= STATUS FILTER ================= */}

          <select
            aria-label="Filter by student status"
            value={status}
            onChange={(event) =>
              setStatus(event.target.value)
            }
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-indigo-400"
          >

            <option value="active">
              Active Students
            </option>

            <option value="inactive">
              Removed Students
            </option>

            <option value="all">
              All Students
            </option>

          </select>

          {/* Reset button */}

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
          >
            <RotateCcw size={16} />
            Reset
          </button>

        </div>

        {/* Filtered count */}

        <p className="mt-4 text-sm text-slate-500">

          Showing{" "}

          <span className="font-semibold text-slate-800">
            {filteredStudents.length}
          </span>

          {" "}of {studentList.length} students

        </p>

        {/* ================= STUDENT TABLE ================= */}

        {filteredStudents.length > 0 ? (

          <div className="mt-4 overflow-x-auto">

            <table className="w-full min-w-[900px] text-left">

              <thead>

                <tr className="border-y border-slate-100 text-xs uppercase tracking-wider text-slate-500">

                  <th className="px-4 py-4 font-semibold">
                    Student
                  </th>

                  <th className="px-4 py-4 font-semibold">
                    Parent
                  </th>

                  <th className="px-4 py-4 font-semibold">
                    Monthly Fee
                  </th>

                  <th className="px-4 py-4 font-semibold">
                    Joining Date
                  </th>

                  <th className="px-4 py-4 font-semibold">
                    Status
                  </th>

                  <th className="px-4 py-4 text-right font-semibold">
                    Action
                  </th>

                </tr>

              </thead>

              <tbody className="divide-y divide-slate-100">

                {filteredStudents.map((student) => (

                  <tr
                    key={student.id}
                    className="transition hover:bg-slate-50/80"
                  >

                    {/* Student information */}

                    <td className="px-4 py-4">

                      <div className="flex items-center gap-3">

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-100 to-violet-100 font-bold text-indigo-700">

                          {student.full_name
                            ?.charAt(0)
                            ?.toUpperCase() || "S"}

                        </div>

                        <div>

                          <Link
                            href={`/dashboard/students/${student.id}`}
                            className="font-semibold text-slate-900 transition hover:text-indigo-600"
                          >
                            {student.full_name}
                          </Link>

                          <p className="mt-1 text-xs text-indigo-600">
                            {student.standard ||
                              "Standard not set"}
                          </p>

                        </div>

                      </div>

                    </td>

                    {/* Parent information */}

                    <td className="px-4 py-4">

                      <p className="font-medium text-slate-700">
                        {student.parent_name || "—"}
                      </p>

                      {student.parent_phone && (

                        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">

                          <Phone size={12} />

                          {student.parent_phone}

                        </p>

                      )}

                    </td>

                    {/* Monthly fee */}

                    <td className="px-4 py-4">

                      <span className="inline-flex items-center gap-1 font-semibold text-slate-800">

                        <IndianRupee size={14} />

                        {Number(
                          student.monthly_fee || 0
                        ).toLocaleString("en-IN")}

                      </span>

                    </td>

                    {/* Joining date */}

                    <td className="px-4 py-4 text-sm text-slate-600">

                      <span className="inline-flex items-center gap-2">

                        <CalendarDays
                          size={15}
                          className="text-slate-400"
                        />

                        {formatDate(student.joining_date)}

                      </span>

                    </td>

                    {/* Student status */}

                    <td className="px-4 py-4">

                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                          student.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-600"
                        }`}
                      >

                        {student.is_active
                          ? "Active"
                          : "Removed"}

                      </span>

                    </td>

                    {/* ================= REMOVE / RESTORE BUTTON ================= */}

                    <td className="px-4 py-4 text-right">

                      <button
                        type="button"
                        disabled={processingId !== null}
                        onClick={() =>
                          handleStudentStatus(student)
                        }
                        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          student.is_active
                            ? "border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        }`}
                      >

                        {processingId === student.id ? (

                          <>
                            <Loader2
                              size={15}
                              className="motion-safe:animate-spin"
                            />
                            Processing...
                          </>

                        ) : student.is_active ? (

                          <>
                            <Trash2 size={15} />
                            Remove
                          </>

                        ) : (

                          <>
                            <RotateCcw size={15} />
                            Restore
                          </>

                        )}

                      </button>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        ) : (

          /* ================= EMPTY STATE ================= */

          <div className="py-16 text-center">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500">

              <Users size={27} />

            </div>

            <h3 className="mt-4 font-semibold text-slate-900">

              {studentList.length === 0
                ? "No students added yet"
                : "No students found"}

            </h3>

            <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">

              {studentList.length === 0
                ? "Add your first student to start managing attendance and fees."
                : "Try another search term or change the standard and status filters."}

            </p>

            {studentList.length === 0 ? (

              <Link
                href="/dashboard/students/new"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >

                <Plus size={17} />

                Add your first student

              </Link>

            ) : (

              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >

                <RotateCcw size={16} />

                Reset Filters

              </button>

            )}

          </div>

        )}

      </div>

    </div>
  );
}