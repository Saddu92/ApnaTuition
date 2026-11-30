import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

import {
  Users,
  CalendarCheck,
  IndianRupee,
  Wallet,
  UserPlus,
  Receipt,
  BookOpen,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Zap,
  GraduationCap,
  ChevronRight,
  Sparkles,
  ChartNoAxesCombined,
  AlertCircle,
  CreditCard,
} from "lucide-react";

// ================= HELPER FUNCTIONS =================

function money(amount) {
  return `₹${Number(amount || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

function getToday() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find(
    (part) => part.type === "year"
  ).value;

  const month = parts.find(
    (part) => part.type === "month"
  ).value;

  const day = parts.find(
    (part) => part.type === "day"
  ).value;

  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  if (!value) return "Not set";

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

function getInitials(name) {
  return (
    name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "S"
  );
}

const studentColors = [
  "from-emerald-300 to-emerald-500",
  "from-green-300 to-green-500",
  "from-emerald-200 to-emerald-400",
  "from-green-400 to-emerald-600",
  "from-emerald-300 to-green-500",
];

// ================= SECTION TITLE =================

function SectionTitle({
  icon: Icon,
  title,
  action,
  href,
}) {
  return (
    <div className="mb-5 flex items-center justify-between gap-3">

      <div className="flex min-w-0 items-center gap-3">

        <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
          <Icon size={20} />
        </div>

        <h2 className="font-bold tracking-tight text-slate-800">
          {title}
        </h2>

      </div>

      {action && href && (
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-blue-600 hover:text-indigo-700"
        >
          {action}
          <ChevronRight size={16} />
        </Link>
      )}

    </div>
  );
}

// ================= ATTENDANCE CHART =================

function AttendanceChart({
  attendanceRecords,
  monthLabel,
}) {
  // Group attendance records by date.

  const grouped = {};

  attendanceRecords.forEach((record) => {
    const date = record.attendance_date;

    if (!grouped[date]) {
      grouped[date] = {
        date,
        present: 0,
        absent: 0,
        late: 0,
        leave: 0,
      };
    }

    if (
      ["present", "absent", "late", "leave"].includes(
        record.status
      )
    ) {
      grouped[date][record.status] += 1;
    }
  });

  const chartData = Object.values(grouped).sort(
    (a, b) => a.date.localeCompare(b.date)
  );

  if (chartData.length === 0) {
    return (
      <div className="py-14 text-center">

        <CalendarCheck
          size={42}
          className="mx-auto text-slate-300"
        />

        <h3 className="mt-4 font-semibold text-slate-700">
          No attendance records yet
        </h3>

        <p className="mt-2 text-sm text-slate-500">
          Start marking attendance to see your class trends.
        </p>

        <Link
          href="/dashboard/attendance"
          className="mt-4 inline-flex rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
        >
          Mark Attendance
        </Link>

      </div>
    );
  }

  const totalPresent = chartData.reduce(
    (total, day) => total + day.present,
    0
  );
  const totalMarked = chartData.reduce(
    (total, day) =>
      total + day.present + day.absent + day.late + day.leave,
    0
  );
  const averagePresentRate = totalMarked
    ? Math.round((totalPresent / totalMarked) * 100)
    : 0;
  const highestCount = Math.max(
    1,
    ...chartData.map((day) =>
      Math.max(day.present, day.absent)
    )
  );

  const max = Math.max(
    5,
    Math.ceil(highestCount / 5) * 5
  );

  const chartWidth = 580;
  const chartHeight = 180;

  function getX(index) {
    return chartData.length === 1
      ? chartWidth / 2
      : (index / (chartData.length - 1)) * chartWidth;
  }

  function getY(value) {
    return chartHeight - (value / max) * chartHeight;
  }

  const presentPoints = chartData
    .map(
      (day, index) =>
        `${getX(index)},${getY(day.present)}`
    )
    .join(" ");

  const absentPoints = chartData
    .map(
      (day, index) =>
        `${getX(index)},${getY(day.absent)}`
    )
    .join(" ");

  const areaPath = `
    M${getX(0)},${chartHeight}
    L${presentPoints.split(" ").join(" L")}
    L${getX(chartData.length - 1)},${chartHeight}
    Z
  `;

  const ticks = Array.from(
    { length: 6 },
    (_, index) => (max / 5) * index
  );

  const labelStep = Math.max(
    1,
    Math.ceil(chartData.length / 6)
  );

  return (
    <div className="w-full">

      <div className="mb-4 grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { label: "Recorded days", value: chartData.length },
          { label: "Present marks", value: totalPresent },
          { label: "Present rate", value: `${averagePresentRate}%` },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-emerald-100/80 bg-white/80 px-3 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 sm:text-xs">{stat.label}</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-slate-800 sm:text-xl">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-600">

          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600 ring-4 ring-emerald-100" />
            Present
          </span>

          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-400 ring-4 ring-slate-100" />
            Absent
          </span>

        </div>

        <span className="rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
          {monthLabel}
        </span>

      </div>

      <svg
        viewBox="0 0 640 230"
        className="w-full overflow-visible"
        role="group"
        aria-label={`Recorded attendance for ${monthLabel}`}
      >

        {/* Chart grid */}

        {ticks.map((value) => {

          const y = 10 + getY(value);

          return (
            <g key={value}>

              <line
                x1="38"
                y1={y}
                x2="618"
                y2={y}
                stroke="#e5e7eb"
                strokeDasharray="4 5"
              />

              <text
                x="25"
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="#9ca3af"
              >
                {value}
              </text>

            </g>
          );
        })}

        <g transform="translate(38, 10)">

          <defs>
            <linearGradient
              id="attendanceFill"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop
                offset="0%"
                stopColor="#10b981"
                stopOpacity="0.24"
              />

              <stop
                offset="100%"
                stopColor="#10b981"
                stopOpacity="0.01"
              />
            </linearGradient>
          </defs>

          <path
            d={areaPath}
            fill="url(#attendanceFill)"
          />

          {/* Present line */}

          <polyline
            points={presentPoints}
            fill="none"
            stroke="#059669"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Absent line */}

          <polyline
            points={absentPoints}
            fill="none"
            stroke="#9ca3af"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          <line
            x1="0"
            y1={chartHeight}
            x2={chartWidth}
            y2={chartHeight}
            stroke="#d1d5db"
            strokeWidth="1"
          />

          {chartData.map((day, index) => (
            <g key={day.date}>

              <circle
                cx={getX(index)}
                cy={getY(day.present)}
                r="5"
                fill="white"
                stroke="#059669"
                strokeWidth="2.5"
                role="img"
                tabIndex={0}
                aria-label={`${formatDate(day.date)}: ${day.present} present, ${day.absent} absent, ${day.late} late, ${day.leave} on leave`}
              >
                <title>
                  {formatDate(day.date)}: {day.present} present, {day.absent} absent, {day.late} late, {day.leave} on leave
                </title>
              </circle>

              <circle
                cx={getX(index)}
                cy={getY(day.absent)}
                r="4"
                fill="white"
                stroke="#9ca3af"
                strokeWidth="2.5"
                role="img"
                tabIndex={0}
                aria-label={`${formatDate(day.date)}: ${day.absent} absent`}
              >
                <title>
                  {formatDate(day.date)}: {day.absent} absent
                </title>
              </circle>

            </g>
          ))}

        </g>

        {/* Date labels */}

        {chartData.map((day, index) => {
          if (index % labelStep !== 0 && index !== chartData.length - 1) {
            return null;
          }

          return (
            <text
              key={day.date}
              x={38 + getX(index)}
              y="218"
              textAnchor="middle"
              fontSize="10"
              fontWeight="500"
              fill="#6b7280"
            >
              {new Date(`${day.date}T00:00:00+05:30`).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                timeZone: "Asia/Kolkata",
              })}
            </text>
          );
        })}

      </svg>

      <p className="mt-2 text-center text-xs text-slate-500">
        Each point represents a recorded attendance date. Focus a point to inspect its breakdown.
      </p>

    </div>
  );
}

// ================= QUICK ACTION =================

function QuickAction({
  href,
  icon: Icon,
  title,
  description,
  gradient,
}) {
  return (
    <Link
      href={href}
      className={`group flex items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-gradient-to-r ${gradient} p-4 text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md`}
    >

      <div className="flex items-center gap-3">

        <div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-700">
          <Icon size={21} />
        </div>

        <div>
          <p className="font-semibold">
            {title}
          </p>

          <p className="mt-1 text-xs text-slate-500">
            {description}
          </p>
        </div>

      </div>

      <ArrowUpRight size={18} className="text-emerald-700 transition-transform group-hover:translate-x-0.5" />

    </Link>
  );
}

// ================= MAIN DASHBOARD =================

export default async function Dashboard() {
  await connection();

  const supabase = await createClient();

  // 1. Verify admin authentication.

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

  // 2. Get today's date and current billing month.

  const today = getToday();

  const currentMonth = `${today.slice(0, 7)}-01`;

  const monthLabel = new Date(
    `${currentMonth}T00:00:00+05:30`
  ).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

  const todayLabel = new Date().toLocaleDateString(
    "en-IN",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }
  );

  // 3. Fetch actual database records.

  const [
    studentsResponse,
    todayAttendanceResponse,
    feesResponse,
    paymentsResponse,
  ] = await Promise.all([

    supabase
      .from("students")
      .select(
        "id, full_name, standard, parent_name, parent_phone, monthly_fee, is_active, created_at"
      )
      .order("created_at", {
        ascending: false,
      }),

    supabase
      .from("attendance")
      .select("student_id, status")
      .eq("attendance_date", today),

    supabase.rpc("get_monthly_fee_summary", {
      p_billing_month: currentMonth,
    }),

    supabase
      .from("payments")
      .select(
        "id, student_id, amount, payment_date, payment_method"
      )
      .order("payment_date", {
        ascending: false,
      })
      .limit(5),

  ]);

  // Fetch monthly attendance in batches to avoid
  // Supabase's default 1,000-row response limit.

  const monthlyAttendance = [];

  let monthlyAttendanceError = null;

  const batchSize = 500;

  for (let offset = 0; ; offset += batchSize) {

    const { data, error } = await supabase
      .from("attendance")
      .select(
        "id, student_id, attendance_date, status"
      )
      .gte("attendance_date", currentMonth)
      .lte("attendance_date", today)
      .order("attendance_date", {
        ascending: true,
      })
      .order("id", {
        ascending: true,
      })
      .range(offset, offset + batchSize - 1);

    if (error) {
      monthlyAttendanceError = error;
      break;
    }

    monthlyAttendance.push(...(data || []));

    if (!data || data.length < batchSize) {
      break;
    }
  }

  // 4. Handle database errors.

  const databaseError =
    studentsResponse.error ||
    todayAttendanceResponse.error ||
    feesResponse.error ||
    paymentsResponse.error ||
    monthlyAttendanceError;

  if (databaseError) {

    console.error("Dashboard data error:", {
      students: studentsResponse.error,
      todayAttendance: todayAttendanceResponse.error,
      fees: feesResponse.error,
      payments: paymentsResponse.error,
      monthlyAttendance: monthlyAttendanceError,
    });

    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6">

        <AlertCircle
          size={28}
          className="text-red-600"
        />

        <h1 className="mt-3 text-lg font-bold text-red-800">
          Unable to load dashboard
        </h1>

        <p className="mt-2 text-sm text-red-700">
          Please check your Supabase permissions and
          refresh the page.
        </p>

      </div>
    );
  }

  // 5. Prepare database data.

  const students = studentsResponse.data || [];

  const todayAttendance =
    todayAttendanceResponse.data || [];

  const feeRecords = feesResponse.data || [];

  const recentPayments = paymentsResponse.data || [];

  const recentStudents = students.slice(0, 5);

  const activeStudents = students.filter(
    (student) => student.is_active
  );

  const activeStudentIds = new Set(
    activeStudents.map((student) => student.id)
  );

  const studentMap = Object.fromEntries(
    students.map((student) => [
      student.id,
      student,
    ])
  );

  // 6. Calculate today's attendance.

  const activeAttendance = todayAttendance.filter(
    (record) =>
      activeStudentIds.has(record.student_id)
  );

  const presentToday = activeAttendance.filter(
    (record) => record.status === "present"
  ).length;

  const absentToday = activeAttendance.filter(
    (record) => record.status === "absent"
  ).length;

  const lateToday = activeAttendance.filter(
    (record) => record.status === "late"
  ).length;

  const leaveToday = activeAttendance.filter(
    (record) => record.status === "leave"
  ).length;

  const notMarkedToday = Math.max(
    0,
    activeStudents.length - activeAttendance.length
  );

  // 7. Calculate actual fee totals.

  const generatedFees = feeRecords.filter(
    (fee) => fee.fee_charge_id
  );

  const totalGenerated = generatedFees.reduce(
    (sum, fee) =>
      sum + Number(fee.monthly_fee || 0),
    0
  );

  const totalCollected = generatedFees.reduce(
    (sum, fee) =>
      sum + Number(fee.total_paid || 0),
    0
  );

  const totalPending = generatedFees.reduce(
    (sum, fee) =>
      sum + Number(fee.pending_amount || 0),
    0
  );

  const pendingStudents = generatedFees.filter(
    (fee) => Number(fee.pending_amount) > 0
  );

  const fullyPaidStudents = generatedFees.filter(
    (fee) => fee.payment_status === "paid"
  ).length;

  const notGeneratedCount = feeRecords.filter(
    (fee) =>
      !fee.fee_charge_id &&
      Number(fee.monthly_fee) > 0
  ).length;

  const collectionPercentage = totalGenerated > 0
    ? Math.min(
        100,
        Math.round(
          (totalCollected / totalGenerated) * 100
        )
      )
    : 0;

  // 8. Students requiring fee follow-up.

  const reminders = [...pendingStudents]
    .sort(
      (a, b) =>
        Number(b.pending_amount) -
        Number(a.pending_amount)
    )
    .slice(0, 5);

  // 9. Dynamic dashboard statistics.

  const stats = [
    {
      title: "Total Students",
      value: students.length,
      note: `${activeStudents.length} active students`,
      icon: Users,
      gradient: "from-emerald-50 to-white",
      iconStyle: "bg-blue-100 text-blue-600",
      href: "/dashboard/students",
    },
    {
      title: "Present Today",
      value: presentToday,
      note: `${absentToday} absent · ${lateToday} late`,
      icon: CalendarCheck,
      gradient: "from-green-50 to-white",
      iconStyle: "bg-emerald-100 text-emerald-600",
      href: "/dashboard/attendance",
    },
    {
      title: "Fees Collected",
      value: money(totalCollected),
      note: monthLabel,
      icon: IndianRupee,
      gradient: "from-white to-emerald-50",
      iconStyle: "bg-violet-100 text-violet-600",
      href: "/dashboard/fees",
    },
    {
      title: "Pending Fees",
      value: money(totalPending),
      note: `${pendingStudents.length} students pending`,
      icon: Wallet,
      gradient: "from-emerald-50 to-white",
      iconStyle: "bg-orange-100 text-orange-600",
      href: "/dashboard/fees",
    },
  ];

  return (
    <div className="space-y-7">

      {/* ================= TOP BAR ================= */}

      <header className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <h2 className="text-xl font-bold text-slate-900">
            Dashboard
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            {todayLabel}
          </p>

        </div>

        {/* <div className="flex items-center gap-3">

          <span className="rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
            Database connected
          </span>

          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 font-bold text-white shadow-md shadow-emerald-200">
            A
          </div>

        </div> */}

      </header>

      {/* ================= WELCOME BANNER ================= */}

      <section className="relative isolate overflow-hidden rounded-[28px] border border-emerald-100 bg-gradient-to-r from-emerald-100 via-white to-green-50 p-6 shadow-sm sm:p-8 lg:p-9">

        <div className="absolute -right-10 -top-24 -z-10 h-64 w-64 rounded-full bg-white/40 blur-3xl" />

        <div className="absolute -bottom-24 right-1/3 -z-10 h-48 w-48 rounded-full bg-emerald-200/40 blur-3xl" />

        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">

          <div className="max-w-2xl">

            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/70 px-3 py-1.5 text-xs font-semibold text-emerald-800">

              <Sparkles size={14} />

              YOUR TUITION AT A GLANCE

            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
              Welcome back, Admin! 👋
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-700 sm:text-base">
              Every small step makes a big difference.
              Here&apos;s what&apos;s happening at your
              tuition center today.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">

              <Link
                href="/dashboard/students/new"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-300/50 transition hover:-translate-y-0.5"
              >

                <UserPlus size={17} />

                Add New Student

              </Link>

              <Link
                href="/dashboard/attendance"
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-100 bg-white/80 px-4 py-3 text-sm font-semibold text-emerald-800 transition hover:bg-white"
              >

                <CalendarCheck size={17} />

                Mark Attendance

              </Link>

            </div>

          </div>

          <div className="hidden shrink-0 items-center justify-center sm:flex">

            <div className="relative flex h-36 w-36 items-center justify-center rounded-[32px] border border-white/70 bg-white/40 shadow-inner backdrop-blur-sm lg:h-44 lg:w-44">

              <div className="absolute inset-3 rounded-[26px] bg-gradient-to-br from-white/90 to-emerald-100/50" />

              <GraduationCap
                size={94}
                strokeWidth={1.3}
                className="relative text-emerald-700 drop-shadow-md"
              />

              <div className="absolute -right-2 top-2 rounded-xl bg-white p-2 text-emerald-500 shadow-md">
                <CheckCircle2 size={22} />
              </div>

              <div className="absolute -bottom-2 -left-2 rounded-xl bg-white p-2 text-amber-500 shadow-md">
                <BookOpen size={22} />
              </div>

            </div>

          </div>

        </div>

      </section>

      {/* ================= STATISTICS ================= */}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {stats.map((stat) => {

          const Icon = stat.icon;

          return (
            <Link
              key={stat.title}
              href={stat.href}
              className={`group relative overflow-hidden rounded-2xl border border-white bg-gradient-to-br ${stat.gradient} p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg`}
            >

              <div className="flex items-start justify-between gap-2">

                <div>

                  <p className="text-sm font-medium text-slate-600">
                    {stat.title}
                  </p>

                  <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                    {stat.value}
                  </p>

                </div>

                <div className={`rounded-2xl p-3 shadow-sm ${stat.iconStyle}`}>
                  <Icon size={23} />
                </div>

              </div>

              <div className="mt-4 flex items-center justify-between gap-2">

                <span className="text-xs font-medium text-slate-600">
                  {stat.note}
                </span>

                <ArrowUpRight
                  size={16}
                  className="text-slate-400 transition group-hover:text-blue-600"
                />

              </div>

            </Link>
          );
        })}

      </section>

      {/* ================= ATTENDANCE STATUS ================= */}

      <section className="rounded-2xl border border-emerald-100/70 bg-gradient-to-br from-white via-white to-emerald-50/60 p-5 shadow-sm">

        <SectionTitle
          icon={CalendarCheck}
          title="Today's Attendance Status"
          action="Manage"
          href="/dashboard/attendance"
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">

          {[
            {
              label: "Present",
              value: presentToday,
              style: "bg-emerald-50 text-emerald-700",
            },
            {
              label: "Absent",
              value: absentToday,
              style: "bg-rose-50 text-rose-700",
            },
            {
              label: "Late",
              value: lateToday,
              style: "bg-amber-50 text-amber-700",
            },
            {
              label: "Leave",
              value: leaveToday,
              style: "bg-violet-50 text-violet-700",
            },
            {
              label: "Not Marked",
              value: notMarkedToday,
              style: "bg-slate-100 text-slate-700",
            },
          ].map((item) => (

            <div
              key={item.label}
              className={`rounded-xl p-4 ${item.style}`}
            >

              <p className="text-sm font-medium">
                {item.label}
              </p>

              <p className="mt-2 text-2xl font-bold">
                {item.value}
              </p>

            </div>

          ))}

        </div>

        {notMarkedToday > 0 && (

          <div className="mt-4 flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-700">

            <AlertCircle size={17} />

            Attendance is not marked for{" "}
            {notMarkedToday} active students.

          </div>

        )}

      </section>

      {/* ================= CHART AND QUICK ACTIONS ================= */}

      <section className="grid gap-6 xl:grid-cols-[1.65fr_1fr]">

        <div className="min-w-0 rounded-2xl border border-emerald-100/70 bg-gradient-to-br from-white via-white to-emerald-50/60 p-5 shadow-sm sm:p-6">

          <SectionTitle
            icon={ChartNoAxesCombined}
            title="Attendance Overview"
          />

          <AttendanceChart
            attendanceRecords={monthlyAttendance}
            monthLabel={monthLabel}
          />

        </div>

        <div className="rounded-2xl border border-emerald-100/70 bg-gradient-to-br from-white via-white to-emerald-50/60 p-5 shadow-sm sm:p-6">

          <SectionTitle
            icon={Zap}
            title="Quick Actions"
          />

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">

            <QuickAction
              href="/dashboard/students/new"
              icon={UserPlus}
              title="Add New Student"
              description="Register a student"
              gradient="from-emerald-50 to-white"
            />

            <QuickAction
              href="/dashboard/attendance"
              icon={CalendarCheck}
              title="Mark Attendance"
              description="Record today's class"
              gradient="from-green-50 to-white"
            />

            <QuickAction
              href="/dashboard/fees"
              icon={Receipt}
              title="Record Fee Payment"
              description="Track a collection"
              gradient="from-white to-emerald-50"
            />

            <QuickAction
              href="/dashboard/students"
              icon={Users}
              title="Manage Students"
              description="View student profiles"
              gradient="from-emerald-50 to-green-50"
            />

          </div>

        </div>

      </section>

      {/* ================= MONTHLY FEE COLLECTION ================= */}

      <section className="rounded-2xl border border-emerald-100/70 bg-gradient-to-br from-white via-white to-emerald-50/60 p-5 shadow-sm sm:p-6">

        <SectionTitle
          icon={Wallet}
          title="Monthly Fee Collection"
          action="View Fees"
          href="/dashboard/fees"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div>

            <p className="text-sm text-slate-500">
              {monthLabel}
            </p>

            <h3 className="mt-2 text-3xl font-extrabold text-slate-900">
              {collectionPercentage}%
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Collection completed
            </p>

          </div>

          <div className="text-right">

            <p className="text-lg font-bold text-emerald-600">
              {money(totalCollected)}
            </p>

            <p className="text-sm text-slate-500">
              of {money(totalGenerated)}
            </p>

          </div>

        </div>

        <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">

          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all"
            style={{
              width: `${collectionPercentage}%`,
            }}
          />

        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">

          <div className="rounded-xl bg-emerald-50 p-4">

            <p className="text-xs font-medium text-emerald-700">
              Fully Paid Students
            </p>

            <p className="mt-2 text-xl font-bold text-emerald-700">
              {fullyPaidStudents}
            </p>

          </div>

          <div className="rounded-xl bg-orange-50 p-4">

            <p className="text-xs font-medium text-orange-700">
              Pending Amount
            </p>

            <p className="mt-2 text-xl font-bold text-orange-700">
              {money(totalPending)}
            </p>

          </div>

          <div className="rounded-xl bg-blue-50 p-4">

            <p className="text-xs font-medium text-blue-700">
              Generated Fee Records
            </p>

            <p className="mt-2 text-xl font-bold text-blue-700">
              {generatedFees.length}
            </p>

          </div>

        </div>

        {notGeneratedCount > 0 && (

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-100 bg-amber-50 p-4">

            <p className="text-sm text-amber-700">
              Monthly fees have not been generated for{" "}
              <strong>{notGeneratedCount}</strong>{" "}
              students.
            </p>

            <Link
              href="/dashboard/fees"
              className="rounded-lg bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-200"
            >
              Generate Fees
            </Link>

          </div>

        )}

        {generatedFees.length === 0 && (

          <p className="mt-4 text-sm text-slate-500">
            No fee charges have been generated for this month.
          </p>

        )}

      </section>

      {/* ================= RECENT STUDENTS AND PENDING FEES ================= */}

      <section className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">

        {/* Recent students */}

        <div className="min-w-0 rounded-2xl border border-emerald-100/70 bg-gradient-to-br from-white via-white to-emerald-50/60 p-5 shadow-sm sm:p-6">

          <SectionTitle
            icon={Users}
            title="Recent Students"
            action="View all"
            href="/dashboard/students"
          />

          {recentStudents.length === 0 ? (

            <div className="py-10 text-center">

              <Users
                size={36}
                className="mx-auto text-slate-300"
              />

              <p className="mt-3 text-sm text-slate-500">
                No students registered yet.
              </p>

            </div>

          ) : (

            <div className="overflow-x-auto">

              <table className="w-full min-w-[520px] text-left">

                <thead>

                  <tr className="border-y border-slate-100 bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">

                    <th className="px-3 py-3">
                      Student
                    </th>

                    <th className="px-3 py-3">
                      Parent
                    </th>

                    <th className="px-3 py-3">
                      Monthly Fee
                    </th>

                    <th className="px-3 py-3">
                      Status
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {recentStudents.map((student, index) => (

                    <tr
                      key={student.id}
                      className="border-b border-slate-100 last:border-0 transition hover:bg-blue-50/40"
                    >

                      <td className="px-3 py-4">

                        <Link
                          href={`/dashboard/students/${student.id}`}
                          className="flex items-center gap-3"
                        >

                          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${studentColors[index % studentColors.length]} text-xs font-bold text-white shadow-sm`}>

                            {getInitials(student.full_name)}

                          </div>

                          <div>

                            <p className="text-sm font-semibold text-slate-800 hover:text-blue-600">
                              {student.full_name}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              {student.standard || "Standard not set"}
                            </p>

                          </div>

                        </Link>

                      </td>

                      <td className="px-3 py-4 text-sm text-slate-500">
                        {student.parent_name || "—"}
                      </td>

                      <td className="px-3 py-4 text-sm font-semibold text-slate-800">
                        {money(student.monthly_fee)}
                      </td>

                      <td className="px-3 py-4">

                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold ${
                          student.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}>

                          <span className={`h-1.5 w-1.5 rounded-full ${
                            student.is_active
                              ? "bg-emerald-500"
                              : "bg-slate-400"
                          }`} />

                          {student.is_active
                            ? "Active"
                            : "Inactive"}

                        </span>

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

        </div>

        {/* Pending fee follow-ups */}

        <div className="rounded-2xl border border-emerald-100/70 bg-gradient-to-br from-white via-white to-emerald-50/60 p-5 shadow-sm sm:p-6">

          <SectionTitle
            icon={CalendarDays}
            title="Pending Fee Follow-ups"
            action="View all"
            href="/dashboard/fees"
          />

          {reminders.length === 0 ? (

            <div className="py-10 text-center">

              <CheckCircle2
                size={36}
                className="mx-auto text-emerald-400"
              />

              <p className="mt-3 text-sm font-medium text-slate-600">

                {generatedFees.length > 0
                  ? "No outstanding generated fees this month."
                  : "No monthly fees generated yet."}

              </p>

            </div>

          ) : (

            <div className="space-y-3">

              {reminders.map((reminder) => (

                <Link
                  key={reminder.student_id}
                  href={`/dashboard/students/${reminder.student_id}`}
                  className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-gradient-to-r from-white to-orange-50/70 p-3 transition hover:border-orange-200"
                >

                  <div className="rounded-xl bg-orange-100 p-2.5 text-orange-600">
                    <Clock3 size={19} />
                  </div>

                  <div className="min-w-0 flex-1">

                    <p className="truncate text-sm font-semibold text-slate-800">
                      {reminder.full_name}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {reminder.payment_status === "partial"
                        ? "Partially paid"
                        : "Unpaid"}
                      {" · "}
                      {monthLabel}
                    </p>

                  </div>

                  <span className="shrink-0 rounded-xl bg-orange-100 px-2.5 py-2 text-xs font-bold text-orange-700">
                    {money(reminder.pending_amount)}
                  </span>

                </Link>

              ))}

            </div>

          )}

          <Link
            href="/dashboard/fees"
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-blue-100 bg-blue-50/70 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
          >

            Manage fee records

            <ArrowUpRight size={16} />

          </Link>

        </div>

      </section>

      {/* ================= RECENT PAYMENTS ================= */}

      <section className="rounded-2xl border border-emerald-100/70 bg-gradient-to-br from-white via-white to-emerald-50/60 p-5 shadow-sm sm:p-6">

        <SectionTitle
          icon={CreditCard}
          title="Recent Payments"
          action="View Fees"
          href="/dashboard/fees"
        />

        {recentPayments.length === 0 ? (

          <div className="py-10 text-center">

            <Wallet
              size={38}
              className="mx-auto text-slate-300"
            />

            <p className="mt-3 text-sm text-slate-500">
              No payments have been recorded yet.
            </p>

          </div>

        ) : (

          <div className="divide-y divide-slate-100">

            {recentPayments.map((payment) => (

              <Link
                key={payment.id}
                href={`/dashboard/students/${payment.student_id}`}
                className="flex items-center gap-3 rounded-xl px-2 py-4 transition hover:bg-slate-50"
              >

                <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">

                  <CheckCircle2 size={22} />

                </div>

                <div className="min-w-0 flex-1">

                  <p className="truncate text-sm font-semibold text-slate-800">

                    {studentMap[payment.student_id]?.full_name ||
                      "Student"}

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

                </div>

                <div className="text-right">

                  <p className="font-bold text-emerald-600">
                    +{money(payment.amount)}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Received
                  </p>

                </div>

              </Link>

            ))}

          </div>

        )}

      </section>

      {/* ================= ENCOURAGEMENT CARD ================= */}

      <section className="relative overflow-hidden rounded-2xl border border-emerald-100 bg-gradient-to-r from-emerald-50 via-white to-green-50 p-6 sm:p-8">

        <div className="absolute -right-10 -top-16 h-44 w-44 rounded-full bg-emerald-200/40 blur-2xl" />

        <div className="relative flex items-start gap-4">

          <div className="rounded-2xl bg-white p-3 text-emerald-700 shadow-sm">

            <GraduationCap size={29} />

          </div>

          <div>

            <h2 className="text-lg font-bold text-slate-900">
              Every student deserves a brighter future ✨
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Keep attendance updated, track fee payments,
              and help parents stay connected with their
              children&apos;s learning journey.
            </p>

          </div>

        </div>

      </section>

    </div>
  );
}