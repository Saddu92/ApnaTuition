
"use client";

import { useFeedbackState, useToast } from "@/app/components/ToastProvider";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, UserPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function AddStudentPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useFeedbackState(true);
  const notify = useToast();

  const [form, setForm] = useState({
    full_name: "",
    parent_name: "",
    parent_phone: "",
    standard: "",
    monthly_fee: "",
    joining_date: "",
  });

  // Set today's date after the component mounts.
  useEffect(() => {
    setForm((previous) => ({
      ...previous,
      joining_date: new Date().toISOString().slice(0, 10),
    }));
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    // Validate the student name.
    if (!form.full_name.trim()) {
      setError("Please enter the student's name.");
      return;
    }

    // Validate the monthly fee.
    if (
      form.monthly_fee === "" ||
      !Number.isFinite(Number(form.monthly_fee)) ||
      Number(form.monthly_fee) < 0
    ) {
      setError("Please enter a valid monthly fee.");
      return;
    }

    // Validate the joining date.
    if (!form.joining_date) {
      setError("Please select a joining date.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      // Check the current Supabase session.
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setError("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }

      // Save the student in Supabase.
      console.log("Ready to save student");
const { error: insertError } = await supabase
  .from("students")
  .insert({
    full_name: form.full_name.trim(),
    parent_name: form.parent_name.trim() || null,
    parent_phone: form.parent_phone.trim() || null,
    standard: form.standard,
    monthly_fee: Number(form.monthly_fee),
    joining_date: form.joining_date,
    is_active: true,
  });

      if (insertError) {
        console.error("Add student error:", insertError);
        setError(
          "Unable to save student: " + insertError.message
        );
        return;
      }

      // Return to the student list after successful insertion.
      notify("Student added successfully.");
      router.push("/dashboard/students");
      router.refresh();
    } catch (err) {
      console.error("Unexpected error:", err);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/dashboard/students"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-600"
        >
          <ArrowLeft size={16} />
          Back to Students
        </Link>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
              <UserPlus size={24} />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Add New Student
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Enter the student's and parent's details.
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="full_name"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Student's Full Name *
              </label>

              <input
                id="full_name"
                name="full_name"
                value={form.full_name}
                onChange={handleChange}
                required
                placeholder="Enter student's full name"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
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
              <label
                htmlFor="parent_name"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Parent's Name
              </label>

              <input
                id="parent_name"
                name="parent_name"
                value={form.parent_name}
                onChange={handleChange}
                placeholder="Enter parent's name"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="parent_phone"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Parent's Phone Number
              </label>

              <input
                id="parent_phone"
                name="parent_phone"
                type="tel"
                value={form.parent_phone}
                onChange={handleChange}
                placeholder="Enter parent's phone number"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="monthly_fee"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Monthly Fee (₹) *
                </label>

                <input
                  id="monthly_fee"
                  name="monthly_fee"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.monthly_fee}
                  onChange={handleChange}
                  required
                  placeholder="e.g. 1000"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="joining_date"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Joining Date *
                </label>

                <input
                  id="joining_date"
                  name="joining_date"
                  type="date"
                  value={form.joining_date}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 pt-4 sm:flex-row sm:justify-end">
              <Link
                href="/dashboard/students"
                className="rounded-xl border border-slate-300 px-5 py-3 text-center text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </Link>

              <button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Saving Student..." : "Save Student"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
