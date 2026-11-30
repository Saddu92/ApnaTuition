
"use client";

import { useFeedbackState } from "@/app/components/ToastProvider";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowLeft,
  Save,
  LoaderCircle,
  UserRound,
} from "lucide-react";

export default function EditStudentPage() {
  const { id } = useParams();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useFeedbackState(true);
  const [success, setSuccess] = useFeedbackState();

  const [form, setForm] = useState({
  full_name: "",
  standard: "",
  parent_name: "",
  parent_phone: "",
  monthly_fee: "",
  joining_date: "",
  is_active: true,
});

  useEffect(() => {
    async function loadStudent() {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("students")
        .select(
          "id, full_name, standard,parent_name, parent_phone, monthly_fee, joining_date, is_active"
        )
        .eq("id", id)
        .maybeSingle();

      if (error) {
        console.error("Load student error:", error);
        setError("Unable to load student details. Check your permissions.");
        setLoading(false);
        return;
      }

      if (!data) {
        setError("Student not found or you do not have permission to view it.");
        setLoading(false);
        return;
      }

      setForm({
        full_name: data.full_name || "",
          standard: data.standard || "",
        parent_name: data.parent_name || "",
        parent_phone: data.parent_phone || "",
        monthly_fee: String(data.monthly_fee ?? 0),
        joining_date: data.joining_date || "",
        is_active: data.is_active,
      });

      setLoading(false);
    }

    if (id) loadStudent();
  }, [id, setError]);

  function handleChange(event) {
    const { name, value, type, checked } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const fee = Number(form.monthly_fee);

    if (!form.full_name.trim()) {
      setError("Please enter the student's name.");
      return;
    }

    if (!Number.isFinite(fee) || fee < 0) {
      setError("Monthly fee must be a valid non-negative amount.");
      return;
    }

    setSaving(true);

    try {
      const supabase = createClient();

      const { error: updateError } = await supabase
        .from("students")
        .update({
          full_name: form.full_name.trim(),
           standard: form.standard,
          parent_name: form.parent_name.trim() || null,
          parent_phone: form.parent_phone.trim() || null,
          monthly_fee: fee,
          joining_date: form.joining_date || null,
          is_active: form.is_active,
        })
        .eq("id", id)
        .select("id");

      if (updateError) {
        console.error("Update student error:", updateError);
        setError("Could not save changes. Check your database permissions.");
        return;
      }

      setSuccess("Student details updated successfully.");

      setTimeout(() => {
        router.push(`/dashboard/students/${id}`);
        router.refresh();
      }, 700);
    } catch (err) {
      console.error(err);
      setError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-3 text-slate-500">
        <LoaderCircle className="motion-safe:animate-spin" size={22} />
        Loading student details...
      </div>
    );
  }

  if (error && !form.full_name) {
    return (
      <div className="space-y-4 rounded-2xl border border-red-200 bg-red-50 p-6">
        <p className="text-red-700">{error}</p>
        <Link
          href="/dashboard/students"
          className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600"
        >
          <ArrowLeft size={16} />
          Back to Students
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href={`/dashboard/students/${id}`}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-indigo-600"
      >
        <ArrowLeft size={17} />
        Back to Student Profile
      </Link>

      <div>
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-100 p-3 text-indigo-600">
            <UserRound size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Edit Student
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Update student and parent information.
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Student Name *
            </label>
            <input
              name="full_name"
              value={form.full_name}
              onChange={handleChange}
              required
              maxLength={150}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
              placeholder="Enter student name"
            />
          </div>
          <div>
  <label
    htmlFor="standard"
    className="mb-2 block text-sm font-medium text-slate-700"
  >
    School Standard / Class *
  </label>

  <select
    id="standard"
    name="standard"
    value={form.standard}
    onChange={handleChange}
    required
    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
  >
    <option value="">Select standard</option>
    <option value="Nursery">Nursery</option>
    <option value="Junior KG">Junior KG</option>
    <option value="Senior KG">Senior KG</option>

    {Array.from({ length: 12 }, (_, i) => (
      <option key={i + 1} value={`Class ${i + 1}`}>
        Class {i + 1}
      </option>
    ))}
  </select>
</div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Parent / Guardian Name
            </label>
            <input
              name="parent_name"
              value={form.parent_name}
              onChange={handleChange}
              maxLength={150}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
              placeholder="Enter parent name"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Parent Phone
            </label>
            <input
              type="tel"
              name="parent_phone"
              value={form.parent_phone}
              onChange={handleChange}
              maxLength={30}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
              placeholder="Enter contact number"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Monthly Fee (₹) *
            </label>
            <input
              type="number"
              name="monthly_fee"
              value={form.monthly_fee}
              onChange={handleChange}
              min="0"
              max="99999999.99"
              step="0.01"
              required
              className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Joining Date
            </label>
            <input
              type="date"
              name="joining_date"
              value={form.joining_date}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-4">
          <input
            type="checkbox"
            name="is_active"
            checked={form.is_active}
            onChange={handleChange}
            className="h-4 w-4 accent-indigo-600"
          />
          <span>
            <span className="block text-sm font-semibold text-slate-800">
              Active student
            </span>
            <span className="mt-1 block text-xs text-slate-500">
              Inactive students remain in your records.
            </span>
          </span>
        </label>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {success && (
          <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
            {success}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
          <Link
            href={`/dashboard/students/${id}`}
            className="rounded-xl border border-slate-200 px-5 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <LoaderCircle size={17} className="motion-safe:animate-spin" />
            ) : (
              <Save size={17} />
            )}
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
