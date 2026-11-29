
import {
  Wallet,
  IndianRupee,
  Clock,
} from "lucide-react";

export default function FeeStats({
  students = [],
}) {
  const totalFees = students.reduce(
    (sum, student) =>
      sum + Number(student.total_fee || 0),
    0
  );

  const totalPaid = students.reduce(
    (sum, student) =>
      sum + Number(student.total_paid || 0),
    0
  );

  const totalBalance = students.reduce(
    (sum, student) =>
      sum + Number(student.pending_amount || 0),
    0
  );

  const formatCurrency = (amount) =>
    `₹${amount.toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })}`;

  const stats = [
    {
      title: "Total Fees",
      value: totalFees,
      description: "Total generated tuition fees",
      icon: Wallet,
      color: "bg-blue-100 text-blue-600",
      textColor: "text-slate-900",
    },
    {
      title: "Total Paid",
      value: totalPaid,
      description: "Payments received against fees",
      icon: IndianRupee,
      color: "bg-emerald-100 text-emerald-600",
      textColor: "text-emerald-600",
    },
    {
      title: "Balance Fees",
      value: totalBalance,
      description: "Total unpaid fees, including upcoming",
      icon: Clock,
      color: "bg-orange-100 text-orange-600",
      textColor: "text-orange-600",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-3">

      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <div
            key={stat.title}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">

              <p className="text-sm font-medium text-slate-500">
                {stat.title}
              </p>

              <div className={`rounded-xl p-3 ${stat.color}`}>
                <Icon size={21} />
              </div>

            </div>

            <h2 className={`mt-4 text-3xl font-bold ${stat.textColor}`}>
              {formatCurrency(stat.value)}
            </h2>

            <p className="mt-2 text-xs text-slate-500">
              {stat.description}
            </p>
          </div>
        );
      })}

    </div>
  );
}
