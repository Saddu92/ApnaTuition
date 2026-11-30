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
        <div key={toast.id} className={`ui-enter pointer-events-auto flex items-center gap-3 rounded-2xl border bg-slate-950 p-3 pl-4 text-sm font-medium text-white shadow-xl ${toast.failed ? "border-rose-400/50" : "border-emerald-400/50"}`}>
          <Icon size={22} aria-hidden="true" className={toast.failed ? "shrink-0 text-rose-300" : "shrink-0 text-emerald-300"} />
          <p aria-hidden="true" className="min-w-0 flex-1 break-words">{toast.message}</p>
          <button type="button" aria-label="Dismiss notification" onClick={() => setToast(null)} className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-white/10"><X size={18} /></button>
        </div>
      )}
    </div>
  );
}
