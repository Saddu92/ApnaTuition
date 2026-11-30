import { Clock, IndianRupee, Wallet } from "lucide-react";
import formatCurrency from "../fees/formatCurrency";

export default function FeeStats({ students, view }) {
  const totals = students.reduce((sum, student) => ({
    billed: sum.billed + Number(student.total_fee || 0),
    paid: sum.paid + Number(student.total_paid || 0),
    balance: sum.balance + Number(student.pending_amount || 0),
  }), { billed: 0, paid: 0, balance: 0 });

  const progress = totals.billed > 0
    ? Math.max(0, Math.min(100, (totals.paid / totals.billed) * 100))
    : 0;

  const stats = [
    { label: "Billed", value: totals.billed, icon: Wallet, color: "bg-indigo-50 text-indigo-700" },
    { label: "Collected", value: totals.paid, icon: IndianRupee, color: "bg-emerald-50 text-emerald-700" },
    { label: "Outstanding", value: totals.balance, icon: Clock, color: "bg-amber-50 text-amber-800" },
  ];

  return (
    <section aria-label="Fee summary" className="overflow-hidden rounded-3xl border border-emerald-100/70 bg-gradient-to-br from-white via-white to-emerald-50/60 shadow-sm">
      <dl className="grid divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="flex items-center gap-3 px-4 py-3 sm:p-5">
            <span className={color + " grid size-10 shrink-0 place-items-center rounded-xl"}><Icon size={19} /></span>
            <div className="min-w-0">
              <dt className="text-sm font-medium text-slate-600">{label}</dt>
              <dd className="break-words text-xl font-bold tracking-tight tabular-nums sm:text-2xl">{formatCurrency(value)}</dd>
            </div>
          </div>
        ))}
      </dl>
      <div className="border-t border-slate-100 px-4 py-4 sm:px-5">
        <div className="mb-2 flex items-center justify-between gap-3 text-sm font-semibold">
          <span id="collection-progress-label">{view === "monthly" ? "Monthly collection" : "Overall collection"}</span>
          <span className="text-emerald-700 tabular-nums">{progress.toFixed(1)}%</span>
        </div>
        <div role="progressbar" aria-labelledby="collection-progress-label" aria-valuenow={Number(progress.toFixed(1))} className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 motion-safe:transition-[width] motion-safe:duration-500" style={{ width: progress + "%" }} />
        </div>
      </div>
    </section>
  );
}
