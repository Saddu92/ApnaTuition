import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

import ParentPortal from "../../dashboard/components/parent-portal.js";

export default function ParentTokenPage({ params }) {
  return (
    <Suspense fallback={<p role="status" className="p-6 text-slate-600">Loading parent portal…</p>}>
      <ParentTokenContent params={params} />
    </Suspense>
  );
}

async function ParentTokenContent({ params }) {
  await connection();

  const { token } = await params;

  const supabase = await createClient();

  // ================= VALIDATE PARENT TOKEN =================

  const {
    data: students,
    error: studentError,
  } = await supabase.rpc("get_parent_student", {
    p_token: token,
  });

  const student = students?.[0];

  if (studentError || !student) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">

          <h1 className="text-xl font-bold text-slate-900">
            Parent Page Not Available
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            This private link is invalid or no longer active.
            Please contact your tuition teacher for a new link.
          </p>

        </div>
      </main>
    );
  }

  // ================= FETCH PARENT DATA =================

  const [
    attendanceResponse,
    feesResponse,
    paymentsResponse,
    noticesResponse,
  ] = await Promise.all([

    supabase.rpc("get_parent_attendance", {
      p_token: token,
    }),

    supabase.rpc("get_parent_fee_summary", {
      p_token: token,
    }),

    supabase.rpc("get_parent_payment_history", {
      p_token: token,
    }),

    supabase.rpc("get_parent_notices", {
      p_token: token,
    }),

  ]);

  // ================= ERROR HANDLING =================

  if (
    attendanceResponse.error ||
    feesResponse.error ||
    paymentsResponse.error
  ) {
    console.error("Parent portal data error:", {
      attendance: attendanceResponse.error,
      fees: feesResponse.error,
      payments: paymentsResponse.error,
    });

    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">

        <div className="max-w-md rounded-3xl border border-red-100 bg-white p-8 text-center shadow-sm">

          <h1 className="text-xl font-bold text-slate-900">
            Unable to Load Portal
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            We are unable to retrieve your records at the moment.
            Please refresh the page or try again later.
          </p>

        </div>

      </main>
    );
  }

  // A notices error should not prevent parents
  // from accessing attendance and fee records.

  if (noticesResponse.error) {
    console.error(
      "Parent notices error:",
      noticesResponse.error
    );
  }

  // ================= FORMAT ATTENDANCE =================

  const attendance = {};

  for (const record of attendanceResponse.data || []) {
    attendance[record.attendance_date] = record.status;
  }

  // ================= PREPARE RECORDS =================

  const feeRecords = feesResponse.data || [];

  const paymentHistory = paymentsResponse.data || [];

  const notices = noticesResponse.data || [];

  // ================= RENDER PORTAL =================

  return (
    <ParentPortal
     student={{
  name: student.full_name,
  className: student.standard || "Standard not set",
  monthlyFee: Number(student.monthly_fee || 0),
  joiningDate: student.joining_date,
}}
      attendance={attendance}
      feeRecords={feeRecords}
      paymentHistory={paymentHistory}
      notices={notices}
      noticesError={Boolean(noticesResponse.error)}
    />
  );
}
