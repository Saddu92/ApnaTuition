import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
      <div className="rounded-2xl bg-indigo-50 p-5">
        <Loader2
          size={32}
          className="animate-spin text-indigo-600"
        />
      </div>

      <h2 className="text-lg font-semibold text-slate-800">
        Loading Dashboard
      </h2>

      <p className="text-sm text-slate-500">
        Please wait while we retrieve your data.
      </p>
    </div>
  );
}