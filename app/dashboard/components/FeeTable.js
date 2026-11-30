
"use client";

import Link from "next/link";

import {
  Wallet,
  Plus,
  CheckCircle2,
  MessageCircle,
} from "lucide-react";

import formatCurrency from "../fees/formatCurrency";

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

const columns = ["Student", "Monthly fee", "Paid", "Total balance", "Actions"];

export default function FeeTable({ students, onRecordPayment, view }) {
  if (!students.length) {
    return (
      <div className="px-4 py-10 text-center">
        <Wallet size={28} className="mx-auto text-indigo-500" />
        <h3 className="mt-3 font-semibold text-slate-900">No matching fee records</h3>
      </div>
    );
  }

  return (
    <div className="@container">
      <table role="table" aria-label="Student fees" className="block w-full text-left @4xl:table">
        <thead role="rowgroup" className="sr-only bg-slate-50 text-sm text-slate-600 @4xl:not-sr-only @4xl:table-header-group">
          <tr role="row">
            {columns.map((column) => <th role="columnheader" scope="col" key={column} className="px-4 py-3 font-semibold">{column}</th>)}
          </tr>
        </thead>
        <tbody role="rowgroup" className="block space-y-3 bg-slate-50/70 p-3 @4xl:table-row-group @4xl:space-y-0 @4xl:bg-white @4xl:p-0">
          {students.map((student) => (
            <FeeRow key={student.student_id} student={student} onRecordPayment={onRecordPayment} view={view} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

const cell = "min-w-0 @4xl:table-cell @4xl:border-t @4xl:border-slate-100 @4xl:px-4 @4xl:py-4 @4xl:align-top";
const mobileLabel = "block text-sm font-medium text-slate-600 @4xl:hidden";

function FeeRow({ student, onRecordPayment, view }) {
  const pending = Number(student.all_pending_amount || 0);
  const cycles = student.pending_cycles || [];
  const reminderLink = pending > 0 ? createReminder(student) : null;
  const initials = (student.full_name || "Student").trim().split(/\s+/).slice(0, 2).map((name) => name.charAt(0)).join("").toUpperCase();

  return (
    <tr role="row" className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-4 @4xl:table-row @4xl:border-0 @4xl:bg-transparent @4xl:p-0 @4xl:hover:bg-slate-50/70">
      <td role="cell" className={cell + " col-span-2"}>
        <Link href={"/dashboard/students/" + student.student_id} className="group flex min-h-11 items-center gap-3 rounded-xl">
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-100 text-sm font-bold text-indigo-700">{initials}</span>
          <span className="min-w-0">
            <span className="block break-words font-semibold group-hover:text-indigo-700">{student.full_name}</span>
            <span className="block text-sm text-slate-600">Standard {student.standard || "—"}{!student.is_active && " · Inactive"}</span>
          </span>
        </Link>
      </td>
      <td role="cell" className={cell + " break-words font-semibold tabular-nums"}>
        <span className={mobileLabel}>Monthly fee</span>
        {formatCurrency(student.monthly_fee)}
      </td>
      <td role="cell" className={cell + " break-words font-semibold text-emerald-700 tabular-nums"}>
        <span className={mobileLabel}>{view === "monthly" ? "Paid this month" : "Total paid"}</span>
        {formatCurrency(student.total_paid)}
        <span className="hidden text-xs font-normal text-slate-600 @4xl:block">{view === "monthly" ? "Selected month" : "All months"}</span>
      </td>
      <td role="cell" className={cell + " col-span-2 border-t border-slate-100 pt-3"}>
        <span className={mobileLabel}>Total balance</span>
        {pending > 0 ? (
          <>
            <span className="font-bold text-amber-800 tabular-nums">{formatCurrency(pending)}</span>
            {cycles.length > 0 && (
              <details className="mt-1 text-sm text-slate-600">
                <summary className="min-h-11 cursor-pointer py-3 font-medium text-indigo-700">{cycles.length} unpaid {cycles.length === 1 ? "cycle" : "cycles"}</summary>
                <ul className="space-y-2 rounded-xl bg-slate-50 p-3">
                  {cycles.map((fee) => (
                    <li key={fee.fee_charge_id}>
                      <div className="flex flex-wrap justify-between gap-x-3 font-semibold text-slate-800">
                        <span>{formatMonth(fee.billing_month)}</span><span>{formatCurrency(fee.pending_amount)}</span>
                      </div>
                      <span className="text-xs">Due {formatDate(fee.due_date)}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </>
        ) : student.fee_charge_id ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-sm font-semibold text-emerald-800"><CheckCircle2 size={16} /> Paid</span>
        ) : <span className="text-sm text-slate-600">No fees in this view</span>}
      </td>
      <td role="cell" className={cell + (pending > 0 ? " col-span-2" : " hidden")}>
        {pending > 0 && (
          <div className="flex flex-wrap gap-2 @4xl:flex-col @4xl:items-start">
            <button type="button" onClick={() => onRecordPayment(student)} className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-sm font-semibold text-white transition hover:bg-indigo-700">
              <Plus size={16} className="shrink-0" /> Record payment
            </button>
            {reminderLink && (
              <a href={reminderLink} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-50 px-3 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100">
                <MessageCircle size={16} className="shrink-0" /> Remind parent
              </a>
            )}
          </div>
        )}
      </td>
    </tr>
  );
}
