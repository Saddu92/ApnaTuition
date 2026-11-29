// import Link from "next/link";
// import { Users, UserPlus, ArrowLeft } from "lucide-react";
// import { createClient } from "@/lib/supabase/server";
// import { redirect } from "next/navigation";
// import { connection } from "next/server";

// export default async function StudentsPage() {
//   await connection();

//   const supabase = await createClient();

//   const {
//     data: { user },
//     error,
//   } = await supabase.auth.getUser();

//   if (error || !user) {
//     redirect("/login");
//   }

//   const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

//   if (!adminEmail || user.email?.toLowerCase() !== adminEmail) {
//     redirect("/login?error=unauthorized");
//   }

//   const { data: students, error: studentsError } = await supabase
//     .from("students")
//     .select(
//       "id, full_name, parent_name, parent_phone, monthly_fee, joining_date, is_active"
//     )
//     .order("full_name", { ascending: true });

//   return (
//     <main className="min-h-screen bg-slate-50 p-5 text-slate-900 sm:p-8">
//       <Link
//         href="/dashboard"
//         className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-blue-600"
//       >
//         <ArrowLeft size={16} />
//         Back to Dashboard
//       </Link>

//       <header className="mt-8 flex flex-wrap items-center justify-between gap-4">
//         <div>
//           <div className="flex items-center gap-2 text-blue-600">
//             <Users size={22} />
//             <span className="text-sm font-medium">Student Management</span>
//           </div>

//           <h1 className="mt-2 text-3xl font-bold">Students</h1>

//           <p className="mt-2 text-sm text-slate-500">
//             Manage your tuition students and their details.
//           </p>
//         </div>

//         <Link
//           href="/dashboard/students/new"
//           className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"
//         >
//           <UserPlus size={18} />
//           Add Student
//         </Link>
//       </header>

//       {studentsError ? (
//         <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
//           Could not load students. Check your Supabase table permissions and
//           Row Level Security policies.
//         </div>
//       ) : students.length === 0 ? (
//         <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-10 text-center">
//           <Users className="mx-auto text-slate-400" size={36} />
//           <h2 className="mt-4 text-lg font-semibold">No students yet</h2>
//           <p className="mt-2 text-sm text-slate-500">
//             Add your first student to get started.
//           </p>
//         </div>
//       ) : (
//         <div className="mt-8 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
//           <table className="w-full min-w-[750px] text-left text-sm">
//             <thead className="bg-slate-100 text-slate-600">
//               <tr>
//                 <th className="p-4">Student</th>
//                 <th className="p-4">Parent</th>
//                 <th className="p-4">Phone</th>
//                 <th className="p-4">Monthly Fee</th>
//                 <th className="p-4">Status</th>
//               </tr>
//             </thead>

//             <tbody className="divide-y divide-slate-100">
//               {students.map((student) => (
//                 <tr key={student.id} className="hover:bg-slate-50">
//                   <td className="p-4 font-medium">{student.full_name}</td>
//                   <td className="p-4">{student.parent_name || "—"}</td>
//                   <td className="p-4">{student.parent_phone || "—"}</td>
//                   <td className="p-4">
//                     ₹{Number(student.monthly_fee).toLocaleString("en-IN")}
//                   </td>
//                   <td className="p-4">
//                     <span
//                       className={`rounded-full px-2.5 py-1 text-xs font-medium ${
//                         student.is_active
//                           ? "bg-emerald-50 text-emerald-700"
//                           : "bg-slate-100 text-slate-600"
//                       }`}
//                     >
//                       {student.is_active ? "Active" : "Inactive"}
//                     </span>
//                   </td>
//                 </tr>
//               ))}
//             </tbody>
//           </table>
//         </div>
//       )}
//     </main>
//   );
// }




import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import StudentsTable from "./students-tables";

export default async function StudentsPage() {
  // Ensure the page uses request-time data.
  await connection();

  const supabase = await createClient();

  const {
    data: students,
    error,
  } = await supabase
    .from("students")
    .select(
  "id, full_name, standard, parent_name, parent_phone, monthly_fee, joining_date, is_active, created_at"
)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Fetch students error:", error);

    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <h1 className="text-xl font-bold text-red-800">
          Unable to load students
        </h1>
        <p className="mt-2 text-sm text-red-700">
          Please check your database permissions and try again.
        </p>
      </div>
    );
  }

  return <StudentsTable students={students || []} />;
}