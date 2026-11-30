
"use client";

import { useFeedbackState } from "@/app/components/ToastProvider";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  LoaderCircle,
  Save,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

function getLocalDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function AttendancePage() {
  const supabase = useMemo(() => createClient(), []);

  const [selectedDate, setSelectedDate] = useState(getLocalDate);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [loadingAttendance, setLoadingAttendance] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useFeedbackState(true);
  const [message, setMessage] = useFeedbackState();

  // Load all active students.
  useEffect(() => {
    let cancelled = false;

    async function loadStudents() {
      setLoadingStudents(true);
      setError("");

      const { data, error } = await supabase
        .from("students")
        .select("id, full_name, standard")
        .eq("is_active", true)
        .order("full_name", { ascending: true });

      if (cancelled) return;

      if (error) {
        setError(`Could not load students: ${error.message}`);
      } else {
        setStudents(data || []);
      }

      setLoadingStudents(false);
    }

    loadStudents();

    return () => {
      cancelled = true;
    };
  }, [supabase, setError]);

  // Load saved attendance whenever the selected date changes.
  useEffect(() => {
    let cancelled = false;

    async function loadAttendance() {
      setLoadingAttendance(true);
      setError("");
      setMessage("");
      setAttendance({});

      const { data, error } = await supabase
        .from("attendance")
        .select("student_id, status")
        .eq("attendance_date", selectedDate);

      if (cancelled) return;

      if (error) {
        setError(`Could not load attendance: ${error.message}`);
      } else {
        const savedAttendance = {};

        (data || []).forEach((record) => {
          savedAttendance[record.student_id] = record.status;
        });

        setAttendance(savedAttendance);
      }

      setLoadingAttendance(false);
    }

    loadAttendance();

    return () => {
      cancelled = true;
    };
  }, [selectedDate, supabase, setError, setMessage]);

  const presentCount = students.filter(
    (student) => attendance[student.id] === "present"
  ).length;

  const absentCount = students.filter(
    (student) => attendance[student.id] === "absent"
  ).length;

  const unmarkedCount = students.filter(
    (student) => !attendance[student.id]
  ).length;

  function markStudent(studentId, status) {
    setAttendance((current) => ({
      ...current,
      [studentId]: status,
    }));

    setMessage("");
    setError("");
  }

  function markAllPresent() {
    setAttendance((current) => {
      const updated = { ...current };

      students.forEach((student) => {
        updated[student.id] = "present";
      });

      return updated;
    });

    setMessage("");
    setError("");
  }

  async function saveAttendance() {
    if (students.length === 0) {
      setError("There are no active students to mark.");
      return;
    }

    const records = students
      .filter((student) => attendance[student.id])
      .map((student) => ({
        student_id: student.id,
        attendance_date: selectedDate,
        status: attendance[student.id],
      }));

    if (records.length === 0) {
      setError("Please mark at least one student before saving.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    const { error } = await supabase
      .from("attendance")
      .upsert(records, {
        onConflict: "student_id,attendance_date",
      });

    if (error) {
      setError(`Could not save attendance: ${error.message}`);
    } else {
      setMessage(
        `Attendance saved successfully for ${records.length} student(s).`
      );
    }

    setSaving(false);
  }

  const isLoading = loadingStudents || loadingAttendance;

  return (
    <div className="min-h-screen space-y-6 bg-slate-50/60 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-indigo-600">
            Student management
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Attendance
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Mark and manage your students&apos; daily attendance.
          </p>
        </div>

        <button
          type="button"
          onClick={markAllPresent}
          disabled={isLoading || students.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-3 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CheckCircle2 size={18} />
          Mark all present
        </button>
      </div>

      {/* Date selector */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <label
          htmlFor="attendance-date"
          className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700"
        >
          <CalendarDays size={18} className="text-indigo-600" />
          Select attendance date
        </label>

        <input
          id="attendance-date"
          type="date"
          value={selectedDate}
          onChange={(event) => setSelectedDate(event.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 sm:max-w-xs"
        />
      </div>

      {/* Attendance summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Total students
            </p>
            <Users size={20} className="text-indigo-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {loadingStudents ? "—" : students.length}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-emerald-800">Present</p>
            <Check size={20} className="text-emerald-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-emerald-700">
            {presentCount}
          </p>
        </div>

        <div className="rounded-2xl border border-rose-100 bg-rose-50/60 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-rose-800">Absent</p>
            <X size={20} className="text-rose-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-rose-700">
            {absentCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {unmarkedCount} not marked
          </p>
        </div>
      </div>

      {/* Success and error messages */}
      {error && (
        <div
          className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {message && (
        <div
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          {message}
        </div>
      )}

      {/* Student attendance list */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-2 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Student attendance
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Select Present or Absent for each student.
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Clock size={16} />
            {selectedDate}
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-3 p-12 text-sm text-slate-500">
            <LoaderCircle size={20} className="motion-safe:animate-spin" />
            Loading students and attendance...
          </div>
        ) : students.length === 0 ? (
          <div className="p-10 text-center">
            <Users size={32} className="mx-auto text-slate-300" />
            <h3 className="mt-3 font-semibold text-slate-800">
              No active students found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Add students or activate existing students to mark attendance.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {students.map((student, index) => {
              const status = attendance[student.id];

              return (
                <div
                  key={student.id}
                  className="flex flex-col gap-4 p-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-700">
                      {index + 1}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">
                        {student.full_name}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {student.standard || "Standard not set"}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
                    <button
                      type="button"
                      onClick={() => markStudent(student.id, "present")}
                      aria-pressed={status === "present"}
                      className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                        status === "present"
                          ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                          : "border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50"
                      }`}
                    >
                      <Check size={16} />
                      Present
                    </button>

                    <button
                      type="button"
                      onClick={() => markStudent(student.id, "absent")}
                      aria-pressed={status === "absent"}
                      className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                        status === "absent"
                          ? "border-rose-600 bg-rose-600 text-white shadow-sm"
                          : "border-rose-200 bg-white text-rose-700 hover:bg-rose-50"
                      }`}
                    >
                      <X size={16} />
                      Absent
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Save attendance */}
        <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/70 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">
            {students.length - unmarkedCount} of {students.length} students
            marked
          </p>

          <button
            type="button"
            onClick={saveAttendance}
            disabled={isLoading || saving || students.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <LoaderCircle size={18} className="motion-safe:animate-spin" />
            ) : (
              <Save size={18} />
            )}
            {saving ? "Saving attendance..." : "Save attendance"}
          </button>
        </div>
      </div>
    </div>
  );
}
