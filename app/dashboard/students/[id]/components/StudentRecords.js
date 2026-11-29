"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  Wallet,
  IndianRupee,
  Clock3,
  CalendarDays,
  CreditCard,
  ClipboardCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Plus,
  Receipt,
} from "lucide-react";

import RecordPaymentModal from "../../../students/[id]/components/StudentRecords.js";

const money = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

function formatDate(value) {
  if (!value) return "—";

  return new Date(
    value.length === 10
      ? `${value}T00:00:00+05:30`
      : value
  ).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function getCurrentMonth() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());

  const year = Number(
    parts.find((part) => part.type === "year").value
  );

  const month = Number(
    parts.find((part) => part.type === "month").value
  );

  return new Date(year, month - 1, 1);
}

const statusStyles = {
  paid: "bg-emerald-100 text-emerald-700",
  partial: "bg-amber-100 text-amber-700",
  unpaid: "bg-rose-100 text-rose-700",
};

const statusLabels = {
  paid: "Paid",
  partial: "Partially Paid",
  unpaid: "Unpaid",
};

const attendanceStyles = {
  present: "bg-emerald-100 text-emerald-700",
  absent: "bg-rose-100 text-rose-700",
  late: "bg-amber-100 text-amber-700",
  leave: "bg-violet-100 text-violet-700",
};

function StatCard({
  icon: Icon,
  title,
  value,
  subtitle,
  color,
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

      <div className="flex items-start justify-between gap-3">

        <p className="text-sm font-medium text-slate-500">
          {title}
        </p>

        <div className={`rounded-xl p-2.5 ${color}`}>
          <Icon size={21} />
        </div>

      </div>

      <p className="mt-4 text-2xl font-extrabold text-slate-900">
        {value}
      </p>

      <p className="mt-1 text-xs text-slate-500">
        {subtitle}
      </p>

    </div>
  );
}

export default function StudentRecords({
  student,
  feeRecords = [],
  paymentHistory = [],
  attendanceRecords = [],
}) {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState("fees");

  const [selectedStudent, setSelectedStudent] =
    useState(null);

  const [month, setMonth] = useState(getCurrentMonth);

  const [success, setSuccess] = useState("");

  // Financial calculations

  const totalFees = feeRecords.reduce(
    (sum, fee) => sum + Number(fee.total_fee || 0),
    0
  );

  const totalCollected = feeRecords.reduce(
    (sum, fee) => sum + Number(fee.total_paid || 0),
    0
  );

  const totalPending = feeRecords.reduce(
    (sum, fee) => sum + Number(fee.pending_amount || 0),
    0
  );

  // Attendance calculations

  const year = month.getFullYear();

  const monthIndex = month.getMonth();

  const monthKey = `${year}-${String(
    monthIndex + 1
  ).padStart(2, "0")}`;

  const monthName = month.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const monthlyAttendance = attendanceRecords.filter(
    (record) =>
      record.attendance_date.startsWith(monthKey)
  );

  const presentCount = monthlyAttendance.filter(
    (record) => record.status === "present"
  ).length;

  const absentCount = monthlyAttendance.filter(
    (record) => record.status === "absent"
  ).length;

  const lateCount = monthlyAttendance.filter(
    (record) => record.status === "late"
  ).length;

  const leaveCount = monthlyAttendance.filter(
    (record) => record.status === "leave"
  ).length;

  const recordedDays = monthlyAttendance.length;

  const attendancePercentage = recordedDays
    ? Math.round(
        ((presentCount + lateCount) / recordedDays) * 100
      )
    : 0;

  // Current month attendance for summary card

  const currentMonth = getCurrentMonth();

  const currentMonthKey = `${currentMonth.getFullYear()}-${String(
    currentMonth.getMonth() + 1
  ).padStart(2, "0")}`;

  const currentAttendance = attendanceRecords.filter(
    (record) =>
      record.attendance_date.startsWith(currentMonthKey)
  );

  const currentPresent = currentAttendance.filter(
    (record) =>
      record.status === "present" ||
      record.status === "late"
  ).length;

  const currentAttendancePercentage =
    currentAttendance.length
      ? Math.round(
          (currentPresent / currentAttendance.length) * 100
        )
      : 0;

  // Prepare attendance calendar

  const attendanceMap = Object.fromEntries(
    monthlyAttendance.map((record) => [
      record.attendance_date,
      record.status,
    ])
  );

  const firstDay = new Date(
    year,
    monthIndex,
    1
  ).getDay();

  const daysInMonth = new Date(
    year,
    monthIndex + 1,
    0
  ).getDate();

  // Open existing payment modal

  function handleRecordPayment(fee) {
    setSuccess("");

    setSelectedStudent({
      student_id: student.id,
      full_name: student.full_name,
      standard: student.standard,
      parent_phone: student.parent_phone,
      fee_charge_id: fee.fee_charge_id,
      monthly_fee: Number(fee.total_fee),
      total_paid: Number(fee.total_paid),
      pending_amount: Number(fee.pending_amount),
      payment_status: fee.payment_status,
      billing_month: fee.billing_month,
    });
  }

  // Refresh server data after successful payment

  function handlePaymentSuccess(payment) {
    setSelectedStudent(null);

    setSuccess(
      `Payment of ${money(
        payment.amount_paid
      )} recorded successfully.`
    );

    router.refresh();
  }

  const tabs = [
    {
      id: "fees",
      label: "Fee History",
      icon: Wallet,
    },
    {
      id: "payments",
      label: "Payments",
      icon: CreditCard,
    },
    {
      id: "attendance",
      label: "Attendance",
      icon: ClipboardCheck,
    },
  ];

  return (
    <section className="space-y-6">

      {/* Financial and attendance overview */}

      <div>

        <h2 className="mb-4 text-lg font-bold text-slate-900">
          Student Overview
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <StatCard
            icon={Wallet}
            title="Total Fees Generated"
            value={money(totalFees)}
            subtitle="All generated fee charges"
            color="bg-blue-100 text-blue-600"
          />

          <StatCard
            icon={IndianRupee}
            title="Total Collected"
            value={money(totalCollected)}
            subtitle="Payments allocated to fees"
            color="bg-emerald-100 text-emerald-600"
          />

          <StatCard
            icon={Clock3}
            title="Outstanding Fees"
            value={money(totalPending)}
            subtitle="Remaining fee balance"
            color="bg-orange-100 text-orange-600"
          />

          <StatCard
            icon={CalendarDays}
            title="Monthly Attendance"
            value={
              currentAttendance.length
                ? `${currentAttendancePercentage}%`
                : "—"
            }
            subtitle="Based on this month's recorded days"
            color="bg-violet-100 text-violet-600"
          />

        </div>

      </div>

      {/* Success notification */}

      {success && (

        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          <CheckCircle2 size={19} />
          {success}
        </div>

      )}

      {/* Student records panel */}

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">

        {/* Tabs */}

        <div className="flex overflow-x-auto border-b border-slate-200">

          {tabs.map((tab) => {
            const Icon = tab.icon;

            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                aria-pressed={activeTab === tab.id}
                className={`flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-5 py-4 text-sm font-semibold transition ${
                  activeTab === tab.id
                    ? "border-indigo-600 bg-indigo-50/50 text-indigo-600"
                    : "border-transparent text-slate-500 hover:bg-slate-50"
                }`}
              >

                <Icon size={18} />

                {tab.label}

              </button>
            );
          })}

        </div>

        {/* ================= FEE HISTORY ================= */}

        {activeTab === "fees" && (

          <div className="p-5 sm:p-6">

            <h3 className="text-lg font-bold text-slate-900">
              Monthly Fee History
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              View generated fees and record outstanding payments.
            </p>

            {feeRecords.length === 0 ? (

              <div className="py-12 text-center">

                <Wallet
                  size={38}
                  className="mx-auto text-slate-300"
                />

                <h4 className="mt-4 font-semibold text-slate-700">
                  No fee records yet
                </h4>

                <p className="mt-1 text-sm text-slate-500">
                  Generate monthly fees from the Fees dashboard.
                </p>

              </div>

            ) : (

              <div className="mt-5 overflow-x-auto">

                <table className="w-full min-w-[800px] text-left text-sm">

                  <thead className="bg-slate-50 text-slate-500">

                    <tr>
                      <th className="p-4">Fee Description</th>
                      <th className="p-4">Total Fee</th>
                      <th className="p-4">Paid</th>
                      <th className="p-4">Pending</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Action</th>
                    </tr>

                  </thead>

                  <tbody className="divide-y divide-slate-100">

                    {feeRecords.map((fee) => (

                      <tr
                        key={fee.fee_charge_id}
                        className="hover:bg-slate-50/60"
                      >

                        <td className="p-4">

                          <p className="font-semibold text-slate-800">
                            {fee.description}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            Due: {formatDate(fee.due_date)}
                          </p>

                        </td>

                        <td className="p-4 font-medium">
                          {money(fee.total_fee)}
                        </td>

                        <td className="p-4 font-semibold text-emerald-600">
                          {money(fee.total_paid)}
                        </td>

                        <td className="p-4 font-semibold text-orange-600">
                          {money(fee.pending_amount)}
                        </td>

                        <td className="p-4">

                          <span
                            className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                              statusStyles[fee.payment_status] ||
                              "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {statusLabels[fee.payment_status] ||
                              "Unknown"}
                          </span>

                        </td>

                        <td className="p-4">

                          {Number(fee.pending_amount) > 0 ? (

                            <button
                              type="button"
                              onClick={() =>
                                handleRecordPayment(fee)
                              }
                              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                            >

                              <Plus size={15} />

                              Record Payment

                            </button>

                          ) : (

                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">

                              <CheckCircle2 size={15} />

                              Fully Paid

                            </span>

                          )}

                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            )}

          </div>

        )}

        {/* ================= PAYMENT HISTORY ================= */}

        {activeTab === "payments" && (

          <div className="p-5 sm:p-6">

            <h3 className="text-lg font-bold text-slate-900">
              Payment History
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              All recorded payment allocations for this student.
            </p>

            {paymentHistory.length === 0 ? (

              <div className="py-12 text-center">

                <Receipt
                  size={38}
                  className="mx-auto text-slate-300"
                />

                <h4 className="mt-4 font-semibold text-slate-700">
                  No payments recorded
                </h4>

                <p className="mt-1 text-sm text-slate-500">
                  Recorded payments will appear here.
                </p>

              </div>

            ) : (

              <div className="mt-5 space-y-3">

                {paymentHistory.map((payment) => (

                  <div
                    key={`${payment.payment_id}-${payment.fee_charge_id}`}
                    className="flex flex-col gap-4 rounded-2xl border border-slate-200 p-4 sm:flex-row sm:items-start"
                  >

                    <div className="flex items-start gap-3">

                      <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                        <CheckCircle2 size={22} />
                      </div>

                      <div className="min-w-0">

                        <h4 className="font-semibold text-slate-800">
                          {payment.description}
                        </h4>

                        <p className="mt-1 text-xs text-slate-500">

                          {formatDate(payment.payment_date)}

                          {" · "}

                          {payment.payment_method === "cash"
                            ? "Cash"
                            : payment.payment_method === "online"
                            ? "Online / UPI"
                            : payment.payment_method}

                        </p>

                        <p className="mt-2 break-all text-xs text-slate-500">

                          Receipt:{" "}

                          {payment.receipt_number || "—"}

                        </p>

                        {payment.notes && (

                          <p className="mt-2 break-words rounded-lg bg-slate-50 p-2 text-xs text-slate-600">
                            Notes: {payment.notes}
                          </p>

                        )}

                      </div>

                    </div>

                    <div className="sm:ml-auto sm:text-right">

                      <p className="text-lg font-bold text-emerald-600">
                        {money(payment.allocated_amount)}
                      </p>

                      <p className="text-xs text-slate-500">
                        Allocated payment
                      </p>

                    </div>

                  </div>

                ))}

              </div>

            )}

          </div>

        )}

        {/* ================= ATTENDANCE ================= */}

        {activeTab === "attendance" && (

          <div className="p-5 sm:p-6">

            {/* Month selector */}

            <div className="flex flex-wrap items-center justify-between gap-4">

              <div>

                <h3 className="text-lg font-bold text-slate-900">
                  Attendance Records
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  {monthName}
                </p>

              </div>

              <div className="flex items-center gap-2">

                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() =>
                    setMonth(
                      new Date(year, monthIndex - 1, 1)
                    )
                  }
                  className="rounded-xl border border-slate-200 p-2 hover:bg-slate-50"
                >
                  <ChevronLeft size={20} />
                </button>

                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() =>
                    setMonth(
                      new Date(year, monthIndex + 1, 1)
                    )
                  }
                  className="rounded-xl border border-slate-200 p-2 hover:bg-slate-50"
                >
                  <ChevronRight size={20} />
                </button>

              </div>

            </div>

            {/* Attendance statistics */}

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">

              {[
                {
                  title: "Present",
                  value: presentCount,
                  style: "bg-emerald-50 text-emerald-700",
                },
                {
                  title: "Absent",
                  value: absentCount,
                  style: "bg-rose-50 text-rose-700",
                },
                {
                  title: "Late",
                  value: lateCount,
                  style: "bg-amber-50 text-amber-700",
                },
                {
                  title: "Leave",
                  value: leaveCount,
                  style: "bg-violet-50 text-violet-700",
                },
              ].map((item) => (

                <div
                  key={item.title}
                  className={`rounded-xl p-4 ${item.style}`}
                >

                  <p className="text-sm font-medium">
                    {item.title}
                  </p>

                  <p className="mt-2 text-2xl font-bold">
                    {item.value}
                  </p>

                </div>

              ))}

            </div>

            {/* Attendance percentage */}

            <div className="mt-5 rounded-2xl bg-slate-50 p-4">

              <div className="flex items-center justify-between">

                <p className="text-sm font-medium text-slate-600">
                  Attendance Percentage
                </p>

                <p className="text-xl font-bold text-indigo-600">
                  {recordedDays
                    ? `${attendancePercentage}%`
                    : "—"}
                </p>

              </div>

              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-200">

                <div
                  className="h-full rounded-full bg-indigo-500 transition-all"
                  style={{
                    width: `${attendancePercentage}%`,
                  }}
                />

              </div>

              <p className="mt-2 text-xs text-slate-500">
                {presentCount + lateCount} attended out of{" "}
                {recordedDays} recorded days.
              </p>

            </div>

            {/* Attendance calendar */}

            <div className="mt-6 max-w-2xl">

              <div className="grid grid-cols-7 gap-2">

                {[
                  "Sun",
                  "Mon",
                  "Tue",
                  "Wed",
                  "Thu",
                  "Fri",
                  "Sat",
                ].map((day) => (

                  <div
                    key={day}
                    className="py-2 text-center text-xs font-semibold text-slate-400"
                  >
                    {day}
                  </div>

                ))}

                {Array.from(
                  { length: firstDay },
                  (_, index) => (
                    <div key={`empty-${index}`} />
                  )
                )}

                {Array.from(
                  { length: daysInMonth },
                  (_, index) => {

                    const day = index + 1;

                    const date = `${monthKey}-${String(
                      day
                    ).padStart(2, "0")}`;

                    const status = attendanceMap[date];

                    return (
                      <div
                        key={date}
                        title={`${date}: ${
                          status || "Not recorded"
                        }`}
                        className={`flex aspect-square items-center justify-center rounded-xl text-sm font-semibold ${
                          attendanceStyles[status] ||
                          "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {day}
                      </div>
                    );
                  }
                )}

              </div>

              {/* Calendar legend */}

              <div className="mt-5 flex flex-wrap gap-4">

                {[
                  ["Present", "bg-emerald-400"],
                  ["Absent", "bg-rose-400"],
                  ["Late", "bg-amber-400"],
                  ["Leave", "bg-violet-400"],
                  ["Not recorded", "bg-slate-300"],
                ].map(([label, color]) => (

                  <div
                    key={label}
                    className="flex items-center gap-2 text-xs text-slate-500"
                  >

                    <span
                      className={`h-3 w-3 rounded-full ${color}`}
                    />

                    {label}

                  </div>

                ))}

              </div>

            </div>

            {/* Attendance history table */}

            <h4 className="mb-3 mt-8 font-bold text-slate-800">
              Daily Attendance History
            </h4>

            {monthlyAttendance.length === 0 ? (

              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                No attendance recorded for this month.
              </p>

            ) : (

              <div className="overflow-x-auto">

                <table className="w-full min-w-[450px] text-left text-sm">

                  <thead className="bg-slate-50 text-slate-500">

                    <tr>
                      <th className="p-3">Date</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Notes</th>
                    </tr>

                  </thead>

                  <tbody className="divide-y divide-slate-100">

                    {monthlyAttendance.map((record) => (

                      <tr key={record.id}>

                        <td className="p-3 font-medium">
                          {formatDate(record.attendance_date)}
                        </td>

                        <td className="p-3">

                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                              attendanceStyles[record.status] ||
                              "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {record.status}
                          </span>

                        </td>

                        <td className="p-3 text-slate-500">
                          {record.notes || "—"}
                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            )}

          </div>

        )}

      </div>

      {/* Reuse existing payment modal */}

      {selectedStudent && (

        <RecordPaymentModal
          key={selectedStudent.fee_charge_id}
          student={selectedStudent}
          onClose={() => setSelectedStudent(null)}
          onSuccess={handlePaymentSuccess}
        />

      )}

    </section>
  );
}