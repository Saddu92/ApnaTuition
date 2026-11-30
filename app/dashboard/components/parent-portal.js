"use client";

import { useState } from "react";
import {
  GraduationCap,
  CalendarDays,
  Wallet,
  Bell,
  CheckCircle2,
  IndianRupee,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  Phone,
  Sparkles,
} from "lucide-react";
import ParentNotices from "./ParentNotices";

const money = (amount) =>
  `₹${Number(amount).toLocaleString("en-IN")}`;

function Panel({ children, className = "" }) {
  return (
    <section
      className={`rounded-3xl border border-emerald-100/70 bg-gradient-to-br from-white via-white to-emerald-50/60 p-5 shadow-sm sm:p-6 ${className}`}
    >
      {children}
    </section>
  );
}

function PanelTitle({ icon: Icon, title, subtitle }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <div className="rounded-2xl bg-blue-50 p-3 text-blue-600">
        <Icon size={21} />
      </div>

      <div>
        <h2 className="font-bold text-slate-800">
          {title}
        </h2>

        {subtitle && (
          <p className="mt-1 text-xs text-slate-500">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

function AttendanceCalendar({ attendance }) {
  const [month, setMonth] = useState(() => {
    const now = new Date();

    return new Date(
      now.getFullYear(),
      now.getMonth(),
      1
    );
  });

  const year = month.getFullYear();
  const monthIndex = month.getMonth();

  const daysInMonth = new Date(
    year,
    monthIndex + 1,
    0
  ).getDate();

  const firstDay = new Date(
    year,
    monthIndex,
    1
  ).getDay();

  const monthName = month.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const keyFor = (day) =>
    `${year}-${String(monthIndex + 1).padStart(
      2,
      "0"
    )}-${String(day).padStart(2, "0")}`;

  const styles = {
    present: "bg-emerald-100 text-emerald-700",
    absent: "bg-rose-100 text-rose-700",
    late: "bg-amber-100 text-amber-700",
    leave: "bg-violet-100 text-violet-700",
  };

  return (
    <Panel>
      <div className="flex items-center justify-between gap-2">
        <PanelTitle
          icon={CalendarDays}
          title="Attendance calendar"
          subtitle="Select a month to view attendance"
        />

        <div className="mb-5 flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() =>
              setMonth(new Date(year, monthIndex - 1, 1))
            }
            className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
          >
            <ChevronLeft size={17} />
          </button>

          <button
            type="button"
            aria-label="Next month"
            onClick={() =>
              setMonth(new Date(year, monthIndex + 1, 1))
            }
            className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>

      <p className="mb-4 text-sm font-semibold text-slate-700">
        {monthName}
      </p>

      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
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
            className="py-2 text-center text-[11px] font-semibold text-slate-400 sm:text-xs"
          >
            {day}
          </div>
        ))}

        {Array.from({ length: firstDay }, (_, i) => (
          <div key={`empty-${i}`} />
        ))}

        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1;
          const status = attendance[keyFor(day)];

          return (
            <div
              key={day}
              title={
                status
                  ? `${day}: ${status}`
                  : `${day}: Not recorded`
              }
              className={`flex aspect-square items-center justify-center rounded-xl text-xs font-semibold sm:text-sm ${
                status && styles[status]
                  ? styles[status]
                  : "bg-slate-200 text-slate-600"
              }`}
            >
              {day}
            </div>
          );
        })}
      </div>

      {/* Attendance legend */}

      <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-slate-100 pt-4">
        {[
          ["Present", "bg-emerald-400"],
          ["Absent", "bg-rose-400"],
          ["Late", "bg-amber-400"],
          ["Leave", "bg-violet-400"],
        ].map(([label, color]) => (
          <span
            key={label}
            className="flex items-center gap-1.5 text-xs text-slate-500"
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${color}`}
            />

            {label}
          </span>
        ))}
      </div>
    </Panel>
  );
}

export default function ParentPortal({
  student,
  attendance: liveAttendance = {},
  feeRecords = [],
  paymentHistory = [],
  notices = [],
  noticesError = false,
}) {
  // Actual student information

  const child = {
    name: student?.name || "Student",
    className: student?.className || "Standard not set",
    monthlyFee: Number(student?.monthlyFee ?? 0),
    attendance: liveAttendance,
  };

  // Get current month in Indian timezone

  const now = new Date();

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);

  const currentYearMonth = `${
    parts.find((p) => p.type === "year").value
  }-${parts.find((p) => p.type === "month").value}`;

  const currentMonth = now.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

  // Find current month's fee charge

  const currentFee = feeRecords.find(
    (fee) =>
      fee.billing_month === `${currentYearMonth}-01`
  );

  // Current month fee calculations

  const totalFee = Number(
    currentFee?.total_fee ?? child.monthlyFee
  );

  const paid = Number(
    currentFee?.total_paid ?? 0
  );

  const pending = Number(
    currentFee?.pending_amount ?? 0
  );

  // Calculate previous months' pending fees

  const previousPending = feeRecords
    .filter(
      (fee) =>
        fee.billing_month &&
        fee.billing_month.slice(0, 7) < currentYearMonth
    )
    .reduce(
      (sum, fee) =>
        sum + Number(fee.pending_amount),
      0
    );

  // Calculate total outstanding balance

  const totalOutstanding = feeRecords.reduce(
    (sum, fee) =>
      sum + Number(fee.pending_amount),
    0
  );

  // Payment status

  const statusLabels = {
    paid: "Paid",
    partial: "Partially paid",
    unpaid: "Unpaid",
  };

  const status = currentFee
    ? statusLabels[currentFee.payment_status] || "Unknown"
    : "Not generated";

  // Payment progress percentage

  const progress =
    currentFee && totalFee > 0
      ? Math.min(
          100,
          Math.round((paid / totalFee) * 100)
        )
      : 0;

  // Format dates

  const formatDate = (value) =>
    value
      ? new Date(
          value.length === 10
            ? `${value}T00:00:00+05:30`
            : value
        ).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
          timeZone: "Asia/Kolkata",
        })
      : "Not set";

  // Calculate monthly attendance

  const monthlyRecords = Object.entries(
    child.attendance
  ).filter(([date]) =>
    date.startsWith(currentYearMonth)
  );

  const presentCount = monthlyRecords.filter(
    ([, status]) =>
      status === "present" || status === "late"
  ).length;

  const recordedCount = monthlyRecords.length;

  const attendancePercent = recordedCount
    ? Math.round(
        (presentCount / recordedCount) * 100
      )
    : 0;

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#f7faf7] via-white to-[#eef8f0] text-slate-800">

      {/* Parent-facing header */}

      <header className="border-b border-white/80 bg-white/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 text-white shadow-md shadow-emerald-200">
              <GraduationCap size={25} />
            </div>

            <div>
              <p className="font-extrabold tracking-tight text-slate-900">
                TuitionPro
              </p>

              <p className="text-xs text-slate-500">
                Parent & Student Portal
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
              <CheckCircle2 size={14} />
              Parent view
            </span>
            <span className="text-[10px] font-medium tracking-wide text-slate-400">Made by MS</span>
          </div>

        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">

        {/* Child profile banner */}

        <section className="relative isolate overflow-hidden rounded-[30px] border border-emerald-100 bg-gradient-to-r from-emerald-100 via-white to-green-50 p-6 text-slate-800 shadow-sm sm:p-8">

          <div className="absolute -right-12 -top-16 -z-10 h-60 w-60 rounded-full bg-white/10 blur-3xl" />

          <div className="absolute -bottom-20 right-1/3 -z-10 h-48 w-48 rounded-full bg-emerald-200/40 blur-3xl" />

          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">

            <div className="flex items-center gap-4">

              {/* Student initials */}

              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[25px] border border-emerald-100 bg-white text-2xl font-extrabold text-emerald-700 shadow-sm sm:h-24 sm:w-24 sm:text-3xl">
                {child.name
                  .split(" ")
                  .map((part) => part[0])
                  .slice(0, 2)
                  .join("")}
              </div>

              <div>
                <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-white/80 px-3 py-1 text-xs font-medium text-emerald-800">
                  <Sparkles size={13} />
                  Student profile
                </div>

                <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                  {child.name}
                </h1>

                <p className="mt-1 text-sm text-slate-600">
                  {child.className}
                </p>
                <div className="mt-2 flex items-center gap-2 text-sm text-slate-500">
  <CalendarDays size={16} />

  <span>
    Joined on:{" "}
    {student.joiningDate
      ? new Date(
          `${student.joiningDate}T00:00:00+05:30`
        ).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "Asia/Kolkata",
        })
      : "Not available"}
  </span>
</div>

                <p className="mt-2 text-sm text-slate-600">
                  Welcome! Here&apos;s your child&apos;s
                  learning overview.
                </p>
              </div>

            </div>

            {/* Attendance percentage */}

            <div className="rounded-2xl border border-emerald-100 bg-white/80 p-4 shadow-sm sm:min-w-44">

              <p className="text-xs text-slate-500">
                Attendance this month
              </p>

              <p className="mt-1 text-3xl font-extrabold">
                {attendancePercent}%
              </p>

              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{
                    width: `${attendancePercent}%`,
                  }}
                />
              </div>

            </div>

          </div>
        </section>

        {/* Summary cards */}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          {[
            {
              title: "Attendance",
              value: `${attendancePercent}%`,
              note: "Based on recorded days",
              icon: CalendarDays,
              style: "from-emerald-50 to-white",
              iconStyle: "bg-blue-100 text-blue-600",
            },
            {
              title: "Monthly tuition fee",
              value: money(totalFee),
              note: currentFee
                ? "Generated monthly fee"
                : "Standard fee · not yet generated",
              icon: IndianRupee,
              style: "from-white to-emerald-50",
              iconStyle: "bg-violet-100 text-violet-600",
            },
            {
              title: `${currentMonth} fee status`,
              value: status,
              note: currentFee
                ? `Pending: ${money(pending)}`
                : "No monthly charge yet",
              icon: Wallet,
              style: "from-amber-50 to-orange-100/70",
              iconStyle: "bg-amber-100 text-amber-600",
            },
            {
              title: "Total outstanding",
              value: money(totalOutstanding),
              note: "All generated fee charges",
              icon: Wallet,
              style: "from-emerald-50 to-white",
              iconStyle: "bg-emerald-100 text-emerald-600",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className={`rounded-2xl border border-white bg-gradient-to-br ${item.style} p-5 shadow-sm`}
              >
                <div className="flex items-start justify-between gap-2">

                  <p className="text-sm font-medium text-slate-600">
                    {item.title}
                  </p>

                  <div
                    className={`rounded-xl p-2.5 ${item.iconStyle}`}
                  >
                    <Icon size={20} />
                  </div>

                </div>

                <p className="mt-4 text-2xl font-extrabold text-slate-900">
                  {item.value}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {item.note}
                </p>

              </div>
            );
          })}

        </section>

        {/* Attendance and fees */}

        <section className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">

          {/* Attendance calendar */}

          <AttendanceCalendar
            attendance={child.attendance}
          />

          <div className="space-y-6">

            {/* Fee details */}

            <Panel>

              <PanelTitle
                icon={Wallet}
                title="Tuition fee details"
                subtitle={currentMonth}
              />

              {currentFee ? (

                <div className="space-y-3 rounded-2xl bg-slate-50 p-4">

                  <div className="flex justify-between gap-2">

                    <p className="font-semibold">
                      {currentFee.description}
                    </p>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        currentFee.payment_status === "paid"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {status}
                    </span>

                  </div>

                  <p className="text-xs text-slate-500">
                    Due date:{" "}
                    {formatDate(currentFee.due_date)}
                  </p>

                  {/* Total fee */}

                  <div className="flex justify-between text-sm">
                    <span>Total fee</span>

                    <strong>
                      {money(totalFee)}
                    </strong>
                  </div>

                  {/* Paid amount */}

                  <div className="flex justify-between text-sm">
                    <span>Paid</span>

                    <strong className="text-emerald-600">
                      {money(paid)}
                    </strong>
                  </div>

                  {/* Pending amount */}

                  <div className="flex justify-between border-t border-slate-200 pt-3">
                    <span>Pending</span>

                    <strong className="text-orange-600">
                      {money(pending)}
                    </strong>
                  </div>

                  {/* Payment progress bar */}

                  <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{
                        width: `${progress}%`,
                      }}
                    />
                  </div>

                  <p className="text-xs text-slate-500">
                    {progress}% paid
                  </p>

                </div>

              ) : (

                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  Fees for this month have not been
                  generated yet.
                </p>

              )}

              {/* Previous outstanding fees */}

              <div className="mt-4 flex justify-between gap-2 text-sm">

                <span>
                  Previous months&apos; pending fees
                </span>

                <strong>
                  {money(previousPending)}
                </strong>

              </div>

              {/* Total outstanding */}

              <div className="mt-3 flex justify-between gap-2 text-sm">

                <span>
                  All outstanding charges
                </span>

                <strong>
                  {money(totalOutstanding)}
                </strong>

              </div>

              {/* Fee history */}

              <h3 className="mb-3 mt-6 text-sm font-bold">
                Fee history
              </h3>

              <div className="space-y-3">

                {feeRecords.length === 0 && (
                  <p className="text-sm text-slate-500">
                    No fee charges recorded yet.
                  </p>
                )}

                {feeRecords.map((fee) => (

                  <div
                    key={fee.fee_charge_id}
                    className="rounded-xl border border-slate-100 p-3 text-sm"
                  >

                    <div className="flex justify-between gap-2">

                      <strong>
                        {fee.description}
                      </strong>

                      <span>
                        {statusLabels[fee.payment_status] ||
                          "Unknown"}
                      </span>

                    </div>

                    <p className="mt-1 text-xs text-slate-500">
                      Fee: {money(fee.total_fee)}
                      {" · "}
                      Paid: {money(fee.total_paid)}
                      {" · "}
                      Pending: {money(fee.pending_amount)}
                    </p>

                  </div>

                ))}

              </div>

              {/* Payment history */}

              <h3 className="mb-3 mt-6 text-sm font-bold">
                Payment history
              </h3>

              <div className="space-y-3">

                {paymentHistory.length === 0 && (
                  <p className="text-sm text-slate-500">
                    No payments recorded yet.
                  </p>
                )}

                {paymentHistory.map((payment, index) => (

                  <div
                    key={`${payment.payment_id}-${index}`}
                    className="flex items-start gap-3 rounded-xl border border-slate-100 p-3"
                  >

                    <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
                      <CheckCircle2 size={19} />
                    </div>

                    <div className="min-w-0 flex-1">

                      <p className="text-sm font-semibold">
                        {payment.description}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">

                        {formatDate(payment.payment_date)}

                        {" · "}

                        {payment.payment_method === "cash"
                          ? "Cash"
                          : payment.payment_method === "online"
                          ? "Online / UPI"
                          : payment.payment_method}

                      </p>

                      <p className="mt-1 break-all text-xs text-slate-500">
                        Receipt:{" "}
                        {payment.receipt_number ||
                          "Not available"}
                      </p>

                    </div>

                    <strong className="text-sm text-emerald-600">
                      {money(payment.allocated_amount)}
                    </strong>

                  </div>

                ))}

              </div>

            </Panel>

            {/* Reminders and notices */}

<Panel>
  <ParentNotices
    notices={notices}
    noticesError={noticesError}
  />
</Panel>

          </div>

        </section>

        {/* Academic progress */}

        <Panel>

          <PanelTitle
            icon={TrendingUp}
            title="Academic progress"
            subtitle="Subject-wise performance"
          />

          <p className="text-sm text-slate-500">
            Academic progress records are not available yet.
          </p>

        </Panel>

        {/* Contact section */}

        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-100 bg-gradient-to-r from-emerald-50 via-white to-green-50 p-5 sm:flex-row sm:items-center sm:p-6">

          <div>

            <h2 className="font-bold text-slate-900">
              Need help with anything?
            </h2>

            <p className="mt-1 text-sm text-slate-600">
              Contact the tuition administrator for fee or
              attendance queries.
            </p>

          </div>

          <div className="inline-flex items-center gap-2 self-start rounded-xl border border-white bg-white/80 px-4 py-3 text-sm font-semibold text-indigo-700 sm:self-auto">

            <Phone size={17} />

            Contact tuition

          </div>

        </section>

        {/* Footer */}

        <footer className="pb-4 text-center text-xs leading-5 text-slate-400">

          TuitionPro · Parent & Student Portal

          <br />

          Your child&apos;s learning journey, all in one
          place.

        </footer>

      </div>

    </main>
  );
}