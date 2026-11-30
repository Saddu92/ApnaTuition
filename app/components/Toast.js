import { useEffect } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

export default function Toast({ toast, setToast, inDialog = false }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.failed ? 9000 : 6500);
    return () => clearTimeout(timer);
  }, [toast, setToast]);

  const Icon = toast?.failed ? AlertCircle : CheckCircle2;

  return (
    <div className={`pointer-events-none fixed inset-x-4 z-[60] sm:left-auto sm:w-96 ${inDialog ? "top-[max(1rem,env(safe-area-inset-top))]" : "bottom-[max(1rem,env(safe-area-inset-bottom))]"}`}>
      <div role="status" aria-atomic="true" className="sr-only">{toast && !toast.failed && <span key={toast.id}>{toast.message}</span>}</div>
      <div role="alert" aria-atomic="true" className="sr-only">{toast?.failed && <span key={toast.id}>{toast.message}</span>}</div>
      {toast && (
        <div key={toast.id} className={`ui-enter pointer-events-auto relative flex items-center gap-3 overflow-hidden rounded-2xl border bg-white p-3 pl-4 text-sm text-slate-800 shadow-2xl shadow-black/15 ${toast.failed ? "border-slate-300" : "border-slate-200"}`}>
          <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-xl ${toast.failed ? "bg-slate-100 text-slate-700" : "bg-emerald-600 text-white"}`}>
            <Icon size={19} />
          </span>
          <div aria-hidden="true" className="min-w-0 flex-1">
            <p className="font-semibold text-slate-950">{toast.failed ? "Action needs attention" : "All set"}</p>
            <p className="mt-0.5 break-words text-slate-600">{toast.message}</p>
          </div>
          <button type="button" aria-label="Dismiss notification" onClick={() => setToast(null)} className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"><X size={18} /></button>
          <span aria-hidden="true" className="toast-progress absolute inset-x-0 bottom-0 h-0.5 origin-left bg-slate-800" style={{ animationDuration: `${toast.failed ? 9000 : 6500}ms` }} />
        </div>
      )}
    </div>
  );
}
