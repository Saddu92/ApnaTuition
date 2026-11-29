import {
  Wallet,
  IndianRupee,
  Clock,
  Users,
} from "lucide-react";

export default function FeeStats({ students = [] }) {
  const generated = students.filter(
    (student) => student.fee_charge_id
  );

  const expected = students.reduce(
    (sum, student) =>
      sum + Number(student.monthly_fee || 0),
    0
  );

  const collected = generated.reduce(
    (sum, student) =>
      sum + Number(student.total_paid || 0),
    0
  );

  const pending = generated.reduce(
    (sum, student) =>
      sum + Number(student.pending_amount || 0),
    0
  );

  const fullyPaid = generated.filter(
    (student) => student.payment_status === "paid"
  ).length;

  const formatCurrency = (amount) =>
    `₹${amount.toLocaleString("en-IN")}`;

  const stats = [
    {
      title: "Total Expected",
      value: formatCurrency(expected),
      description: "Estimated monthly fees",
      icon: Wallet,
      color: "bg-blue-100 text-blue-600",
    },
    {
      title: "Total Collected",
      value: formatCurrency(collected),
      description: "Applied to this month's fees",
      icon: IndianRupee,
      color: "bg-emerald-100 text-emerald-600",
    },
    {
      title: "Total Pending",
      value: formatCurrency(pending),
      description: "Outstanding generated fees",
      icon: Clock,
      color: "bg-orange-100 text-orange-600",
    },
    {
      title: "Fully Paid Students",
      value: `${fullyPaid}/${students.length}`,
      description: "Students with completed payments",
      icon: Users,
      color: "bg-purple-100 text-purple-600",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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

            <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
              {stat.value}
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