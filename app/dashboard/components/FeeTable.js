
"use client";

import Link from "next/link";

import {
  Wallet,
  Plus,
  CheckCircle2,
  MessageCircle,
} from "lucide-react";

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

function formatMonth(date) {
  if (!date) return "—";

  return new Date(`${date}T00:00:00+05:30`)
    .toLocaleDateString("en-IN", {
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    });
}

function formatDate(date) {
  if (!date) return "—";

  return new Date(`${date}T00:00:00+05:30`)
    .toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    });
}

// WhatsApp reminder for due fees only
function createReminder(student) {
  let phone = String(student.parent_phone || "")
    .replace(/\D/g, "");

  if (phone.length === 11 && phone.startsWith("0")) {
    phone = phone.slice(1);
  }

  if (phone.length === 10) {
    phone = `91${phone}`;
  }

  if (!/^91[6-9]\d{9}$/.test(phone)) {
    return null;
  }

  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const dueMonths = (student.pending_cycles || [])
    .filter(
      (fee) =>
        fee.due_date &&
        fee.due_date <= today &&
        Number(fee.pending_amount) > 0
    );

  if (!dueMonths.length) return null;

  const total = dueMonths.reduce(
    (sum, fee) => sum + Number(fee.pending_amount),
    0
  );

  const details = dueMonths
    .map(
      (fee) =>
        `${formatMonth(fee.billing_month)}: ${formatCurrency(
          fee.pending_amount
        )}`
    )
    .join("\n");

  const message = `Dear Parent,

The following tuition fees are pending for *${student.full_name}*:

${details}

*Total Due: ${formatCurrency(total)}*

Kindly arrange the payment.

Thank you!
Tuition Administration`;

  return `https://wa.me/${phone}?text=${encodeURIComponent(
    message
  )}`;
}

export default function FeeTable({
  students = [],
  onRecordPayment,
  view = "overall",
}) {
  if (!students.length) {
    return (
      <div className="py-16 text-center">
        <Wallet
          size={32}
          className="mx-auto text-slate-400"
        />

        <h3 className="mt-3 font-semibold text-slate-900">
          No students found
        </h3>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[800px] text-left">

        <thead className="border-b border-slate-200 bg-slate-50">
          <tr>
            {[
              "Student",
              "Monthly Fee",
              "Total Paid",
              "Balance Fees",
              "Action",
            ].map((heading) => (
              <th
                key={heading}
                className="whitespace-nowrap px-5 py-4 text-xs font-semibold uppercase text-slate-500"
              >
                {heading}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">

          {students.map((student) => {
            const pending = Number(
              student.all_pending_amount || 0
            );

            const pendingMonths =
              student.pending_cycles || [];

            const reminderLink =
              createReminder(student);

            const initials = (
              student.full_name || "Student"
            )
              .split(" ")
              .filter(Boolean)
              .slice(0, 2)
              .map((name) => name[0])
              .join("")
              .toUpperCase();

            return (
              <tr
                key={student.student_id}
                className="align-top transition hover:bg-slate-50"
              >

                {/* Student name */}

                <td className="px-5 py-5">
                  <Link
                    href={`/dashboard/students/${student.student_id}`}
                    className="group flex items-center gap-3"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-sm font-bold text-blue-700">
                      {initials}
                    </div>

                    <div>
                      <p className="font-semibold text-slate-900 group-hover:text-blue-600">
                        {student.full_name}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Standard {student.standard || "—"}
                      </p>

                      {!student.is_active && (
                        <p className="mt-1 text-xs text-red-500">
                          Inactive
                        </p>
                      )}
                    </div>
                  </Link>
                </td>

                {/* Actual monthly fee */}

                <td className="whitespace-nowrap px-5 py-5 font-semibold text-slate-900">
                  {formatCurrency(student.monthly_fee)}
                </td>

                {/* Paid fees */}

                <td className="whitespace-nowrap px-5 py-5">
                  <p className="font-bold text-emerald-600">
                    {formatCurrency(student.total_paid)}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    {view === "overall"
                      ? "All months"
                      : "Selected month"}
                  </p>
                </td>

                {/* Balance with month-wise details */}

                <td className="px-5 py-5">

                  {pending > 0 ? (
                    <div>
                      <p className="text-lg font-bold text-orange-600">
                        {formatCurrency(pending)}
                      </p>

                      <div className="mt-3 min-w-[180px] space-y-2">

                        {pendingMonths.map((fee) => (
                          <div
                            key={fee.fee_charge_id}
                            className="rounded-lg bg-slate-50 px-3 py-2"
                          >
                            {/* <div className="flex items-center justify-between gap-4 text-xs">
                              <span className="font-medium text-slate-600">
                                {formatMonth(
                                  fee.billing_month
                                )}
                              </span>

                              <span className="font-semibold text-slate-900">
                                {formatCurrency(
                                  fee.pending_amount
                                )}
                              </span>
                            </div> */}

                            <p className="mt-1 text-[11px] text-slate-400">
                              Due: {formatDate(fee.due_date)}
                            </p>
                          </div>
                        ))}

                      </div>
                    </div>
                  ) : student.fee_charge_id ? (
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-600">
                      <CheckCircle2 size={16} />
                      Fully Paid
                    </span>
                  ) : (
                    <span className="text-sm text-slate-400">
                      No fees generated in view
                    </span>
                  )}

                </td>

                {/* Simple actions */}

                <td className="px-5 py-5">

                  {pending > 0 ? (
                    <div className="flex flex-col items-start gap-2">

                      <button
                        type="button"
                        onClick={() =>
                          onRecordPayment(student)
                        }
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        <Plus size={15} />
                        Record Payment
                      </button>

                      {reminderLink && (
                        <a
                          href={reminderLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          <MessageCircle size={15} />
                          Remind Parent
                        </a>
                      )}

                    </div>
                  ) : (
                    <span className="text-sm text-slate-400">
                      —
                    </span>
                  )}

                </td>

              </tr>
            );
          })}

        </tbody>
      </table>
    </div>
  );
}
