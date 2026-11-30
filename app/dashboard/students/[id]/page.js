import Link from "next/link";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";

import {
  ArrowLeft,
  UserRound,
  Phone,
  CalendarDays,
  IndianRupee,
  BookOpen,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import StudentRecords from "./components/StudentRecords";
import ShareParentPortal from "./components/ShareParentPortal";

// ================= FORMAT DATE =================

function formatDate(date) {
  if (!date) return "Not provided";

  return new Date(`${date}T00:00:00`).toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  );
}

// ================= DETAIL CARD =================

function DetailCard({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center gap-3">

        <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
          <Icon size={20} />
        </div>

        <div className="min-w-0">

          <p className="text-sm text-slate-500">
            {label}
          </p>

          <p className="mt-1 break-words font-semibold text-slate-900">
            {value}
          </p>

        </div>

      </div>
    </div>
  );
}

// ================= STUDENT PROFILE =================

export default async function StudentProfilePage({ params }) {
  await connection();

  const { id } = await params;
  const supabase = await createClient();

  // ================= 1. VERIFY ADMIN =================

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const adminEmail = process.env.ADMIN_EMAIL
    ?.trim()
    .toLowerCase();

  if (
    !adminEmail ||
    user.email?.toLowerCase() !== adminEmail
  ) {
    redirect("/login?error=unauthorized");
  }

  // ================= 2. FETCH STUDENT =================

  const { data: student, error } = await supabase
    .from("students")
    .select(
      "id, full_name, standard, parent_name, parent_phone, monthly_fee, joining_date, is_active, created_at"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("Student profile error:", error);

    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6">

        <h1 className="text-lg font-bold text-red-800">
          Unable to load student
        </h1>

        <p className="mt-2 text-sm text-red-700">
          Please check the database permissions and try again.
        </p>

      </div>
    );
  }

  if (!student) {
    notFound();
  }

  // ================= 3. FETCH STUDENT RECORDS =================

  const [
    feesResponse,
    paymentsResponse,
    attendanceResponse,
  ] = await Promise.all([

    supabase.rpc("get_student_fee_history", {
      p_student_id: id,
    }),

    supabase.rpc("get_student_payment_history", {
      p_student_id: id,
    }),

    supabase
      .from("attendance")
      .select("id, attendance_date, status, notes")
      .eq("student_id", id)
      .order("attendance_date", {
        ascending: false,
      }),

  ]);

  const recordsError =
    feesResponse.error ||
    paymentsResponse.error ||
    attendanceResponse.error;

  if (recordsError) {
    console.error("Student records error:", {
      fees: feesResponse.error,
      payments: paymentsResponse.error,
      attendance: attendanceResponse.error,
    });
  }

  const feeRecords = feesResponse.data || [];

  const paymentHistory = paymentsResponse.data || [];

  const attendanceRecords = attendanceResponse.data || [];

  // ================= 4. RENDER PAGE =================

  return (
    <div className="space-y-7">

      {/* ================= BACK BUTTON ================= */}

      <Link
        href="/dashboard/students"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-indigo-600"
      >
        <ArrowLeft size={17} />
        Back to All Students
      </Link>

      {/* ================= STUDENT PROFILE BANNER ================= */}

      <section className="overflow-hidden rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-100 via-white to-green-50 p-6 text-slate-800 shadow-sm sm:p-9">

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">

          {/* Student initials */}

          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-emerald-100 bg-white text-3xl font-bold text-emerald-700 shadow-sm">

            {student.full_name
              ?.trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part[0]?.toUpperCase())
              .join("") || "S"}

          </div>

          {/* Student name and class */}

          <div className="min-w-0 flex-1">

            <p className="text-sm font-medium text-emerald-800">
              Student Profile
            </p>

            <h1 className="mt-1 text-3xl font-bold">
              {student.full_name}
            </h1>

            <p className="mt-2 text-sm text-slate-600">
              {student.standard || "Standard not set"}
            </p>

            <p className="mt-1 break-all text-xs text-slate-500">
              Student ID: {student.id}
            </p>

          </div>

          {/* Edit student button */}

          <Link
            href={`/dashboard/students/${student.id}/edit`}
            className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            Edit Student
          </Link>

          {/* Student status */}

          <span
            className={`w-fit rounded-full px-4 py-2 text-sm font-semibold ${
              student.is_active
                ? "bg-emerald-100 text-emerald-800"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            {student.is_active
              ? "Active Student"
              : "Inactive Student"}
          </span>

        </div>

      </section>

      {/* ================= STUDENT INFORMATION ================= */}

      <section>

        <h2 className="mb-4 text-lg font-bold text-slate-900">
          Student Information
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

          <DetailCard
            icon={BookOpen}
            label="School Standard / Class"
            value={student.standard || "Not provided"}
          />

          <DetailCard
            icon={UserRound}
            label="Parent / Guardian"
            value={student.parent_name || "Not provided"}
          />

          <DetailCard
            icon={Phone}
            label="Parent Phone"
            value={student.parent_phone || "Not provided"}
          />

          <DetailCard
            icon={IndianRupee}
            label="Monthly Tuition Fee"
            value={`₹${Number(
              student.monthly_fee || 0
            ).toLocaleString("en-IN")}`}
          />

          <DetailCard
            icon={CalendarDays}
            label="Joining Date"
            value={formatDate(student.joining_date)}
          />

          <DetailCard
            icon={CalendarDays}
            label="Record Created"
            value={formatDate(
              student.created_at?.slice(0, 10)
            )}
          />

        </div>

      </section>

      {/* ================= PRIVATE PARENT PORTAL ================= */}

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex items-start gap-4">

            {/* Portal icon */}

            <div className="shrink-0 rounded-2xl bg-emerald-50 p-4 text-emerald-600">
              <ShieldCheck size={28} />
            </div>

            {/* Portal information */}

            <div>

              <h2 className="text-lg font-bold text-slate-900">
                Private Parent Portal
              </h2>

              <p className="mt-1 max-w-lg text-sm leading-6 text-slate-500">
                Share a private link with the parent to access
                their child's attendance, fee records, payment
                history, notices and available academic progress
                without login.
              </p>

              {/* Registered parent mobile number */}

              <div className="mt-3 flex items-center gap-2 text-sm text-slate-600">

                <Phone size={15} />

                <span>
                  {student.parent_phone ||
                    "Parent mobile number not provided"}
                </span>

              </div>

              {/* Missing phone warning */}

              {!student.parent_phone && (

                <p className="mt-2 text-xs font-medium text-amber-600">
                  Add a parent mobile number to enable
                  WhatsApp sharing.
                </p>

              )}

            </div>

          </div>

          {/* Share parent portal button */}

{student.is_active ? (

  <ShareParentPortal student={student} />

) : (

  <span className="rounded-xl bg-slate-100 px-5 py-3 text-center text-sm font-medium text-slate-500">
    Student is inactive
  </span>

)}

        </div>

        {/* Parent portal features */}

        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">

          {[
            "Attendance",
            "Fee Status",
            "Payment History",
            "Notices",
          ].map((feature) => (

            <span
              key={feature}
              className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700"
            >
              {feature}
            </span>

          ))}

        </div>

      </section>

      {/* ================= LIVE STUDENT RECORDS ================= */}

      {recordsError ? (

        <div className="rounded-2xl border border-red-200 bg-red-50 p-5">

          <h2 className="font-semibold text-red-800">
            Unable to load student records
          </h2>

          <p className="mt-2 text-sm text-red-700">
            Fee, payment or attendance records could not
            be loaded. Please refresh the page and try again.
          </p>

        </div>

      ) : (

        <StudentRecords
          student={student}
          feeRecords={feeRecords}
          paymentHistory={paymentHistory}
          attendanceRecords={attendanceRecords}
        />

      )}

    </div>
  );
}