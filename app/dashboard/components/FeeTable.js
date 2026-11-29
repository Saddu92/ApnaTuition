"use client";

import Link from "next/link";

import {
  ArrowUpRight,
  Plus,
  Wallet,
  MessageCircle,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import {
  createFeeReminderLink,
  formatCurrency,
} from "../../../lib/supabase/whatsapp";

const statusStyles = {
  paid: "bg-emerald-100 text-emerald-700",
  partial: "bg-amber-100 text-amber-700",
  unpaid: "bg-red-100 text-red-700",
  not_generated: "bg-slate-100 text-slate-600",
};

const statusLabels = {
  paid: "Paid",
  partial: "Partial",
  unpaid: "Unpaid",
  not_generated: "Not Generated",
};

export default function FeeTable({
  students = [],
  onRecordPayment,
  billingMonth,
}) {
  if (students.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="rounded-2xl bg-slate-100 p-4">
          <Wallet className="text-slate-400" size={30} />
        </div>

        <h3 className="mt-4 font-semibold text-slate-900">
          No students found
        </h3>

        <p className="mt-1 text-sm text-slate-500">
          Try changing your search or filter.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1000px] text-left">

        {/* Table headings */}

        <thead className="border-b border-slate-200 bg-slate-50">
          <tr>
            {[
              "Student",
              "Monthly Fee",
              "Collected",
              "Pending",
              "Status",
              "Action",
            ].map((heading) => (
              <th
                key={heading}
                className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                {heading}
              </th>
            ))}
          </tr>
        </thead>

        {/* Table records */}

        <tbody className="divide-y divide-slate-100">

          {students.map((student) => {

            const initials = (student.full_name || "Student")
              .split(" ")
              .filter(Boolean)
              .slice(0, 2)
              .map((name) => name[0])
              .join("")
              .toUpperCase();

            // Check whether the student has outstanding fees.

            const hasPendingFees =
              Boolean(student.fee_charge_id) &&
              Number(student.pending_amount) > 0;

            // Generate the WhatsApp reminder link.

            const reminderLink =
              hasPendingFees && billingMonth
                ? createFeeReminderLink(
                    student,
                    billingMonth
                  )
                : null;

            return (
              <tr
                key={student.student_id}
                className="transition hover:bg-slate-50"
              >

                {/* Student details */}

                <td className="px-5 py-4">

                  <Link
                    href={`/dashboard/students/${student.student_id}`}
                    className="group flex items-center gap-3"
                  >

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-sm font-semibold text-blue-700">
                      {initials}
                    </div>

                    <div>

                      <p className="flex items-center gap-1 font-semibold text-slate-900 group-hover:text-blue-600">
                        {student.full_name}
                        <ArrowUpRight size={13} />
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Standard {student.standard || "—"}
                      </p>

                    </div>

                  </Link>

                </td>

                {/* Monthly fee */}

                <td className="px-5 py-4 font-medium text-slate-900">
                  {formatCurrency(student.monthly_fee)}
                </td>

                {/* Collected amount */}

                <td className="px-5 py-4 font-medium text-emerald-600">
                  {formatCurrency(student.total_paid)}
                </td>

                {/* Pending amount */}

                <td className="px-5 py-4 font-medium text-orange-600">
                  {student.fee_charge_id
                    ? formatCurrency(student.pending_amount)
                    : "—"}
                </td>

                {/* Payment status */}

                <td className="px-5 py-4">

                  <span
                    className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                      statusStyles[student.payment_status] ||
                      statusStyles.not_generated
                    }`}
                  >
                    {statusLabels[student.payment_status] ||
                      "Unknown"}
                  </span>

                </td>

                {/* Payment and reminder actions */}

                <td className="px-5 py-4">

                  {student.payment_status === "paid" ? (

                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-emerald-600">

                      <CheckCircle2 size={16} />

                      Fully Paid

                    </span>

                  ) : !student.fee_charge_id ? (

                    <span className="text-xs text-slate-400">
                      Generate fees first
                    </span>

                  ) : hasPendingFees ? (

                    <div className="flex flex-wrap items-center gap-2">

                      {/* Record Payment Button */}

                      <button
                        type="button"
                        onClick={() => onRecordPayment(student)}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-100"
                      >

                        <Plus size={15} />

                        Record Payment

                      </button>

                      {/* WhatsApp Reminder Button */}

                      {reminderLink ? (

                        <a
                          href={reminderLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Send fee reminder to ${student.full_name}'s parent`}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                        >

                          <MessageCircle size={15} />

                          Send Reminder

                        </a>

                      ) : (

                        <span
                          title={
                            !billingMonth
                              ? "Billing month is missing"
                              : "Parent phone number is missing or invalid"
                          }
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-500"
                        >

                          <AlertCircle size={14} />

                          {!billingMonth
                            ? "Month unavailable"
                            : "Invalid Phone"}

                        </span>

                      )}

                    </div>

                  ) : (

                    <span className="text-xs text-slate-500">
                      No outstanding balance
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