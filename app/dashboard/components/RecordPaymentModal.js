
"use client";

import { useEffect, useRef, useState } from "react";

import {
  X,
  Wallet,
  Banknote,
  Smartphone,
  Loader2,
  AlertCircle,
  CheckCircle2,
  MessageCircle,
  CalendarDays,
  Clock,
  RefreshCw,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import Toast from "@/app/components/Toast";
import formatCurrency from "../fees/formatCurrency";
import styles from "../fees/fees.module.css";

const supabase = createClient();
function getTodayIST() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const get = (type) =>
    parts.find((part) => part.type === type).value;

  return `${get("year")}-${get("month")}-${get("day")}`;
}

// Convert currency to integer paise
const toPaise = (amount) =>
  Math.round(Number(amount || 0) * 100);

// Format date
function formatDate(date) {
  if (!date) return "—";

  const value =
    date.length === 10
      ? `${date}T00:00:00+05:30`
      : date;

  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

// Format billing month
function formatMonth(date) {
  if (!date) return "Tuition Fee";

  return new Date(
    `${date}T00:00:00+05:30`
  ).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

// Due status configuration
const dueStatusConfig = {
  overdue: {
    label: "Overdue",
    className: "bg-red-100 text-red-700",
  },
  due_today: {
    label: "Due Today",
    className: "bg-orange-100 text-orange-700",
  },
  upcoming: {
    label: "Upcoming",
    className: "bg-blue-100 text-blue-700",
  },
  paid: {
    label: "Paid",
    className: "bg-emerald-100 text-emerald-700",
  },
  unknown: {
    label: "Unknown",
    className: "bg-slate-100 text-slate-600",
  },
};

export default function RecordPaymentModal({
  student,
  onClose,
  onSuccess,
}) {
  const studentId = student.student_id || student.id;

  const storageKey = `tuitionpro:pending-payment:${studentId}`;

  const [fees, setFees] = useState([]);
  const [selectedMonths, setSelectedMonths] = useState([]);
  const [amounts, setAmounts] = useState({});

  const [paymentMethod, setPaymentMethod] =
    useState("cash");

  const [notes, setNotes] = useState("");
  const [paymentDate, setPaymentDate] =
  useState(getTodayIST);

  const [fetching, setFetching] = useState(true);
  const [loading, setLoading] = useState(false);

  const [error, setErrorMessage] = useState("");
  const [fetchError, setFetchError] = useState("");
  const [toast, setToast] = useState(null);

  const [paymentResult, setPaymentResult] =
    useState(null);

  const [pendingRequest, setPendingRequest] =
    useState(null);

  const [reloadKey, setReloadKey] = useState(0);
  

  const submitting = useRef(false);
  const dialogRef = useRef(null);

  function setError(message) {
    setErrorMessage(message);
    setToast(message ? { message, failed: true } : null);
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement;
    const originalOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";

    return () => {
      dialog.close();
      document.body.style.overflow = originalOverflow;
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);

  // Fetch all pending billing cycles
  useEffect(() => {
    let cancelled = false;

    async function fetchPendingFees() {
      setFetching(true);
      setFetchError("");
      setError("");

      try {
        if (!studentId) {
          throw new Error("Student ID is missing.");
        }

        // Recover an unconfirmed payment after reload
        const savedRequest =
          sessionStorage.getItem(storageKey);

        if (savedRequest) {
          const request = JSON.parse(savedRequest);

          if (!cancelled) {
            setPendingRequest(request);
            setPaymentMethod(request.p_payment_method);
setNotes(request.p_notes || "");

if (request.p_payment_date) {
  setPaymentDate(request.p_payment_date);
}
          }
        }

        // Generate missing billing cycles
        const { error: generationError } =
          await supabase.rpc("generate_recurring_fees");

        if (generationError) {
          throw generationError;
        }

        // Fetch pending fees for this student
        const { data, error: rpcError } =
          await supabase.rpc(
            "get_student_pending_fees",
            {
              p_student_id: studentId,
            }
          );

        if (rpcError) throw rpcError;

        if (cancelled) return;

        const records = data || [];

        setFees(records);

        // Default amount for each month
        const initialAmounts = {};

        records.forEach((fee) => {
          initialAmounts[fee.fee_charge_id] =
            String(fee.pending_amount);
        });

        // Automatically select the clicked month,
        // if it still has pending fees.
        const initialSelection = records.some(
          (fee) =>
            fee.fee_charge_id === student.fee_charge_id
        )
          ? [student.fee_charge_id]
          : [];

        setAmounts(initialAmounts);
        setSelectedMonths(initialSelection);
        if (reloadKey > 0) setToast({ message: "Pending fees loaded." });

      } catch (err) {
        console.error("Fetch pending fees error:", err);

        if (!cancelled) {
          setFetchError("Unable to load pending fees. Please try again.");
          setToast({ message: "Unable to load pending fees.", failed: true });
        }
      } finally {
        if (!cancelled) {
          setFetching(false);
        }
      }
    }

    fetchPendingFees();

    return () => {
      cancelled = true;
    };
  }, [
    studentId,
    student.fee_charge_id,
    storageKey,
    reloadKey,
  ]);

  // Lock editing while a transaction is unconfirmed
  const formLocked = loading || Boolean(pendingRequest);

  // Calculate total outstanding balance
  const totalOutstandingPaise = fees.reduce(
    (total, fee) =>
      total + toPaise(fee.pending_amount),
    0
  );

  // Calculate currently due balance
  const currentlyDuePaise = fees
    .filter(
      (fee) =>
        fee.due_status === "overdue" ||
        fee.due_status === "due_today"
    )
    .reduce(
      (total, fee) =>
        total + toPaise(fee.pending_amount),
      0
    );

  // Calculate upcoming balance
  const upcomingBalancePaise = fees
    .filter(
      (fee) => fee.due_status === "upcoming"
    )
    .reduce(
      (total, fee) =>
        total + toPaise(fee.pending_amount),
      0
    );

  // Calculate overdue balance
  const overdueBalancePaise = fees
    .filter(
      (fee) => fee.due_status === "overdue"
    )
    .reduce(
      (total, fee) =>
        total + toPaise(fee.pending_amount),
      0
    );

  // Calculate selected payment total
  const totalPaymentPaise = selectedMonths.reduce(
    (total, id) => {
      const amount = Number(amounts[id]);

      return total + (
        Number.isFinite(amount) && amount > 0
          ? toPaise(amount)
          : 0
      );
    },
    0
  );

  const totalPayment = totalPaymentPaise / 100;

  // Calculate remaining outstanding after payment
  const remainingAmount = Math.max(
    0,
    totalOutstandingPaise - totalPaymentPaise
  ) / 100;

  // Calculate currently due balance after payment
  const selectedDuePaymentPaise = fees
    .filter(
      (fee) =>
        selectedMonths.includes(fee.fee_charge_id) &&
        (
          fee.due_status === "overdue" ||
          fee.due_status === "due_today"
        )
    )
    .reduce((total, fee) => {
      const amount = Number(
        amounts[fee.fee_charge_id]
      );

      if (!Number.isFinite(amount) || amount <= 0) {
        return total;
      }

      return total + Math.min(
        toPaise(amount),
        toPaise(fee.pending_amount)
      );
    }, 0);

  const remainingDue = Math.max(
    0,
    currentlyDuePaise - selectedDuePaymentPaise
  ) / 100;

  // Select or deselect an individual month
  function toggleMonth(fee) {
    if (formLocked) return;

    const id = fee.fee_charge_id;

    setError("");

    setSelectedMonths((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  }

  // Select all pending months
  function selectAllMonths() {
    if (formLocked) return;

    setSelectedMonths(
      fees.map((fee) => fee.fee_charge_id)
    );

    setError("");
  }

  // Clear all selections
  function clearAllMonths() {
    if (formLocked) return;

    setSelectedMonths([]);
    setError("");
  }

  // Select only currently due months
  function selectDueMonths() {
    if (formLocked) return;

    setSelectedMonths(
      fees
        .filter(
          (fee) =>
            fee.due_status === "overdue" ||
            fee.due_status === "due_today"
        )
        .map((fee) => fee.fee_charge_id)
    );

    setError("");
  }

  // Update individual month amount
  function updateAmount(id, value) {
    if (formLocked) return;

    setAmounts((previous) => ({
      ...previous,
      [id]: value,
    }));

    setError("");
  }

  // Set full pending payment
  function setFullPayment(fee) {
    updateAmount(
      fee.fee_charge_id,
      String(fee.pending_amount)
    );
  }

  // Set half pending payment
  function setHalfPayment(fee) {
    const halfPaise = Math.ceil(
      toPaise(fee.pending_amount) / 2
    );

    updateAmount(
      fee.fee_charge_id,
      (halfPaise / 100).toFixed(2)
    );
  }

  // Validate payment amounts
  function isValidAmount(fee) {
    if (!fee) return false;

    const rawAmount = String(
      amounts[fee.fee_charge_id] || ""
    );

    const amount = Number(rawAmount);

    return (
      /^\d+(\.\d{1,2})?$/.test(rawAmount) &&
      Number.isFinite(amount) &&
      amount > 0 &&
      toPaise(amount) <= toPaise(fee.pending_amount)
    );
  }

  const isValidPayment =
    selectedMonths.length > 0 &&
    selectedMonths.every((id) => {
      const fee = fees.find(
        (item) => item.fee_charge_id === id
      );

      return isValidAmount(fee);
    });

  // Execute a new or previously unconfirmed transaction
  async function executePayment(request) {
    if (submitting.current || paymentResult) return;

    submitting.current = true;

    setLoading(true);
    setError("");
    setToast(null);

    try {
      // Persist the exact request before sending it.
      // This protects retries after a page reload.
      sessionStorage.setItem(
        storageKey,
        JSON.stringify(request)
      );

      setPendingRequest(request);

    const rpcName = request.p_payment_date
  ? "record_multi_month_payment_v2"
  : "record_multi_month_payment";

const { data, error: rpcError } =
  await supabase.rpc(rpcName, request);

      if (rpcError) throw rpcError;

      // New RPC returns a JSON object
      if (!data?.payment_id) {
        throw new Error(
          "Payment confirmation unavailable."
        );
      }

      setPaymentResult(data);
      setPendingRequest(null);
      setToast({ message: `${formatCurrency(data.amount_paid)} recorded for ${data.student_name || student.full_name}.` });

    } catch (err) {
      console.error("Record payment error:", err);

      setError(
        "Unable to confirm payment. Check payment history or retry the same request."
      );
      setToast({ message: "Payment could not be confirmed.", failed: true });
      return;

    } finally {
      submitting.current = false;
      setLoading(false);
    }

    try {
      sessionStorage.removeItem(storageKey);
    } catch (err) {
      console.error("Unable to clear saved payment request:", err);
    }
  }

  // Submit payment
  async function handleSubmit(event) {
    event.preventDefault();

    if (
      submitting.current ||
      paymentResult ||
      pendingRequest ||
      fetching ||
      fetchError
    ) {
      return;
    }

    setError("");

    if (!studentId) {
      setError("Student ID is missing.");
      return;
    }

    if (!selectedMonths.length) {
      setError("Select at least one billing month.");
      return;
    }

    if (!isValidPayment) {
      setError(
        "Enter a valid payment amount for every selected month."
      );
      return;
    }

    if (!["cash", "online"].includes(paymentMethod)) {
      setError("Select a valid payment method.");
      return;
    }
    if (!paymentDate) {
  setError("Please select the actual payment date.");
  return;
}

if (paymentDate > getTodayIST()) {
  setError("Payment date cannot be in the future.");
  return;
}

    const allocations = selectedMonths.map((id) => ({
      fee_charge_id: id,
      amount: toPaise(amounts[id]) / 100,
    }));

  const confirmed = window.confirm(
  `Record ${formatCurrency(totalPayment)} for ${
    selectedMonths.length
  } billing month(s)?\n\nPayment Date: ${
    formatDate(paymentDate)
  }`
);
    if (!confirmed) return;

   const request = {
  p_student_id: studentId,
  p_allocations: allocations,
  p_payment_method: paymentMethod,
  p_request_id: crypto.randomUUID(),
  p_payment_date: paymentDate,
  p_notes: notes.trim() || null,
};

    await executePayment(request);
  }

  // Retry using the exact same request ID and allocations
  async function retryPayment() {
    if (!pendingRequest || submitting.current) return;

    await executePayment(pendingRequest);
  }

  // Generate month-wise WhatsApp confirmation
  function getWhatsAppLink() {
    if (!paymentResult) return null;

    let phone = String(
      paymentResult.parent_phone || ""
    ).replace(/\D/g, "");

    if (phone.length === 11 && phone.startsWith("0")) {
      phone = phone.slice(1);
    }

    if (phone.length === 10) {
      phone = `91${phone}`;
    }

    if (!/^91[6-9]\d{9}$/.test(phone)) {
      return null;
    }

    const monthDetails = (
      paymentResult.allocations || []
    )
      .map((allocation, index) => {
        return `${index + 1}. *${formatMonth(
          allocation.billing_month
        )}*
Billing Period: ${formatDate(
          allocation.period_start
        )} - ${formatDate(allocation.period_end)}
Due Date: ${formatDate(allocation.due_date)}
Amount Received: ${formatCurrency(
          allocation.amount_paid
        )}
Remaining: ${formatCurrency(
          allocation.remaining_amount
        )}
Status: ${
          Number(allocation.remaining_amount) === 0
            ? "Fully Paid"
            : "Partially Paid"
        }`;
      })
      .join("\n\n");

    const message = `Dear Parent,

We have successfully received the tuition fee payment for *${paymentResult.student_name}*.

*Payment Details*

Total Amount Received: ${formatCurrency(
      paymentResult.amount_paid
    )}
Payment Method: ${
      paymentResult.payment_method === "cash"
        ? "Cash"
        : "Online / UPI"
    }
Payment Date: ${formatDate(paymentResult.payment_date)}

*Month-wise Payment Breakdown*

${monthDetails}

*Overall Fee Summary*

Currently Due: ${formatCurrency(
      paymentResult.currently_due
    )}
Upcoming Fees: ${formatCurrency(
      paymentResult.upcoming_balance
    )}
Total Outstanding: ${formatCurrency(
      paymentResult.total_outstanding
    )}

Receipt No: ${paymentResult.receipt_number}

Thank you for your payment and continued support!

Regards,
Shaikh Nazia`;

    return `https://wa.me/${phone}?text=${encodeURIComponent(
      message
    )}`;
  }

  function handleDone() {
    if (paymentResult) {
      onSuccess?.(paymentResult);
    }
  }

  function handleClose() {
    if (loading) return;

    if (paymentResult) {
      handleDone();
      return;
    }

    if (pendingRequest) {
      const confirmed = window.confirm(
        "This payment has not been confirmed. Its request is saved in this browser tab. Reopen this student to retry the same transaction. Close anyway?"
      );

      if (!confirmed) return;
    }

    onClose?.();
  }

  const whatsappLink = getWhatsAppLink();

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="payment-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      className={styles.paymentDialog + " fixed inset-x-0 bottom-0 m-0 max-h-[94dvh] w-full max-w-none overflow-y-auto rounded-t-3xl bg-white text-slate-900 shadow-2xl sm:inset-0 sm:m-auto sm:max-w-2xl sm:rounded-3xl"}
    >

        {/* Modal header */}

        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white p-5 sm:p-6">

          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-blue-100 p-3 text-blue-600">
              <Wallet size={22} />
            </div>

            <div>
              <h2
                id="payment-modal-title"
                className="text-xl font-bold text-slate-900"
              >
                Record Payment
              </h2>

              <p className="text-sm text-slate-500">
                {student.full_name} · Standard {student.standard || "—"}
              </p>
            </div>

          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleClose}
            aria-label="Close payment modal"
            className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-600 hover:bg-slate-100 disabled:opacity-50"
          >
            <X size={22} />
          </button>

        </div>

        {paymentResult ? (

          /* Payment success screen */

          <div className="p-5 sm:p-6">

            <div className="flex flex-col items-center text-center">

              <div className="rounded-full bg-emerald-100 p-5 text-emerald-600">
                <CheckCircle2 size={45} />
              </div>

              <h3 className="mt-4 text-xl font-bold text-slate-900">
                Payment Successful!
              </h3>

              <h2 className="mt-5 text-4xl font-bold text-emerald-600">
                {formatCurrency(paymentResult.amount_paid)}
              </h2>

            </div>

            {/* Student and payment information */}

            <div className="mt-6 space-y-3 rounded-2xl bg-slate-50 p-5 text-sm">

              <div className="flex justify-between gap-3">
                <span className="text-slate-500">
                  Student
                </span>

                <span className="text-right font-semibold">
                  {paymentResult.student_name}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">
                  Payment Method
                </span>

                <span className="font-semibold capitalize">
                  {paymentResult.payment_method}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">
                  Payment Date
                </span>

                <span className="font-semibold">
                  {formatDate(paymentResult.payment_date)}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">
                  Billing Months
                </span>

                <span className="font-semibold">
                  {paymentResult.allocations?.length || 0}
                </span>
              </div>

            </div>

            {/* Month-wise payment breakdown */}

            <h3 className="mt-6 font-bold text-slate-900">
              Month-wise Payment Breakdown
            </h3>

            <div className="mt-3 space-y-3">

              {(paymentResult.allocations || []).map(
                (allocation) => (

                  <div
                    key={allocation.fee_charge_id}
                    className="rounded-2xl border border-slate-200 p-4"
                  >

                    <div className="flex items-center justify-between gap-2">

                      <h4 className="font-bold text-slate-900">
                        {formatMonth(
                          allocation.billing_month
                        )}
                      </h4>

                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          Number(
                            allocation.remaining_amount
                          ) === 0
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-orange-100 text-orange-700"
                        }`}
                      >
                        {Number(
                          allocation.remaining_amount
                        ) === 0
                          ? "Fully Paid"
                          : "Partial"}
                      </span>

                    </div>

                    <p className="mt-1 text-xs text-slate-500">
                      {formatDate(allocation.period_start)}
                      {" — "}
                      {formatDate(allocation.period_end)}
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-3 text-sm">

                      <div>
                        <p className="text-slate-500">
                          Amount Received
                        </p>

                        <p className="font-bold text-emerald-600">
                          {formatCurrency(
                            allocation.amount_paid
                          )}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-slate-500">
                          Remaining
                        </p>

                        <p className="font-bold text-orange-600">
                          {formatCurrency(
                            allocation.remaining_amount
                          )}
                        </p>
                      </div>

                    </div>

                  </div>

                )
              )}

            </div>

            {/* Updated balances */}

            <div className="mt-5 space-y-3 rounded-2xl bg-slate-50 p-5 text-sm">

              <div className="flex justify-between">
                <span className="text-slate-500">
                  Currently Due
                </span>

                <span className="font-bold text-red-600">
                  {formatCurrency(
                    paymentResult.currently_due
                  )}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">
                  Upcoming Fees
                </span>

                <span className="font-bold text-blue-600">
                  {formatCurrency(
                    paymentResult.upcoming_balance
                  )}
                </span>
              </div>

              <div className="flex justify-between border-t border-slate-200 pt-3">
                <span className="font-semibold">
                  Total Outstanding
                </span>

                <span className="font-bold text-orange-600">
                  {formatCurrency(
                    paymentResult.total_outstanding
                  )}
                </span>
              </div>

              <div className="border-t border-slate-200 pt-3">

                <p className="text-xs text-slate-500">
                  Receipt Number
                </p>

                <p className="mt-1 break-all text-xs font-semibold text-slate-700">
                  {paymentResult.receipt_number}
                </p>

              </div>

            </div>

            {/* WhatsApp confirmation */}

            {whatsappLink ? (

              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3.5 font-semibold text-white transition hover:bg-emerald-700"
              >
                <MessageCircle size={20} />
                Send WhatsApp Confirmation
              </a>

            ) : (

              <p className="mt-5 rounded-xl bg-amber-50 p-3 text-sm text-amber-700">
                Payment is saved, but a valid parent phone
                number is not available.
              </p>

            )}

            <button
              type="button"
              onClick={handleDone}
              className="mt-3 w-full rounded-xl border border-slate-200 py-3 font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Done
            </button>

          </div>

        ) : pendingRequest ? (

          /* Unconfirmed payment recovery */

          <div className="space-y-5 p-6">

            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">

              <div className="flex items-center gap-2 font-bold text-amber-800">
                <AlertCircle size={20} />
                Unconfirmed Payment
              </div>

              <p className="mt-2 text-sm text-amber-700">
                A previous payment request has not been
                confirmed. Retry the same request to avoid
                creating a duplicate payment.
              </p>

              <p className="mt-4 text-sm text-amber-700">
                Payment Amount
              </p>

              <p className="text-2xl font-bold text-amber-900">
                {formatCurrency(
                  pendingRequest.p_allocations.reduce(
                    (total, item) =>
                      total + Number(item.amount),
                    0
                  )
                )}
              </p>

             <p className="mt-2 text-sm text-amber-700">
  {pendingRequest.p_allocations.length} billing
  month(s)
</p>
<p className="mt-2 text-sm text-amber-700">
  Payment Date:{" "}
  <strong>
    {pendingRequest.p_payment_date
      ? formatDate(pendingRequest.p_payment_date)
      : "Original payment request"}
  </strong>
</p>
            </div>

            {error && (
              <div
                className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={retryPayment}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-4 font-semibold text-white disabled:opacity-50"
            >
              {loading ? (
                <Loader2 size={20} className="motion-safe:animate-spin" />
              ) : (
                <RefreshCw size={20} />
              )}

              {loading
                ? "Confirming Payment..."
                : "Retry Same Payment"}
            </button>

            <p className="text-center text-xs text-slate-500">
              If the error persists, verify the payment
              history before attempting another transaction.
            </p>

          </div>

        ) : fetching ? (

          /* Loading state */

          <div className="flex flex-col items-center justify-center p-12">

            <Loader2
              size={36}
              className="motion-safe:animate-spin text-blue-600"
            />

            <p className="mt-4 font-semibold text-slate-700">
              Loading pending fees...
            </p>

            <p className="mt-1 text-center text-sm text-slate-500">
              Checking billing cycles and payment records
            </p>

          </div>

        ) : fetchError ? (

          /* Fetch error state */

          <div className="p-6">

            <div className="rounded-2xl bg-red-50 p-5 text-red-700">

              <div className="flex items-center gap-2 font-bold">
                <AlertCircle size={20} />
                Unable to load fees
              </div>

              <p className="mt-2 text-sm">
                {fetchError}
              </p>

            </div>

            <button
              type="button"
              onClick={() => {
                setToast(null);
                setReloadKey((previous) => previous + 1);
              }}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 font-semibold text-white"
            >
              <RefreshCw size={18} />
              Try Again
            </button>

          </div>

        ) : (

          /* Multi-month payment form */

          <form
            onSubmit={handleSubmit}
            className="space-y-5 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6"
          >

            {/* Fee summary cards */}

            <div className="grid grid-cols-2 gap-3">

              <div className="rounded-2xl border border-red-100 bg-red-50 p-4">

                <p className="text-xs font-medium text-red-600">
                  Currently Due
                </p>

                <p className="mt-2 text-xl font-bold text-red-700">
                  {formatCurrency(
                    currentlyDuePaise / 100
                  )}
                </p>

              </div>

              <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">

                <p className="text-xs font-medium text-blue-600">
                  Upcoming Fees
                </p>

                <p className="mt-2 text-xl font-bold text-blue-700">
                  {formatCurrency(
                    upcomingBalancePaise / 100
                  )}
                </p>

              </div>

              <div className="rounded-2xl border border-orange-100 bg-orange-50 p-4">

                <p className="text-xs font-medium text-orange-600">
                  Overdue Fees
                </p>

                <p className="mt-2 text-xl font-bold text-orange-700">
                  {formatCurrency(
                    overdueBalancePaise / 100
                  )}
                </p>

              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">

                <p className="text-xs font-medium text-slate-500">
                  Total Outstanding
                </p>

                <p className="mt-2 text-xl font-bold text-slate-900">
                  {formatCurrency(
                    totalOutstandingPaise / 100
                  )}
                </p>

              </div>

            </div>

            {/* Empty state */}

            {fees.length === 0 ? (

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">

                <CheckCircle2
                  size={40}
                  className="mx-auto text-emerald-600"
                />

                <h3 className="mt-3 font-bold text-emerald-800">
                  No Pending Monthly Fees
                </h3>

                <p className="mt-2 text-sm text-emerald-700">
                  No unpaid monthly billing cycles are
                  currently available.
                </p>

                <button
                  type="button"
                  onClick={handleClose}
                  className="mt-5 rounded-xl bg-emerald-600 px-6 py-2.5 font-semibold text-white"
                >
                  Close
                </button>

              </div>

            ) : (

              <>

                {/* Month selection */}

                <div>

                  <div className="flex items-center justify-between gap-2">

                    <h3 className="font-bold text-slate-900">
                      Select Billing Months
                    </h3>

                    <span className="text-xs font-medium text-blue-600">
                      {selectedMonths.length} selected
                    </span>

                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">

                    <button
                      type="button"
                      disabled={formLocked}
                      onClick={selectAllMonths}
                      className="min-h-11 rounded-xl bg-blue-50 px-3 text-sm font-semibold text-blue-600"
                    >
                      Select All
                    </button>

                    <button
                      type="button"
                      disabled={formLocked}
                      onClick={selectDueMonths}
                      className="min-h-11 rounded-xl bg-orange-50 px-3 text-sm font-semibold text-orange-600"
                    >
                      Select Due Only
                    </button>

                    <button
                      type="button"
                      disabled={formLocked}
                      onClick={clearAllMonths}
                      className="min-h-11 rounded-xl bg-slate-100 px-3 text-sm font-semibold text-slate-600"
                    >
                      Clear All
                    </button>

                  </div>

                  <div className="mt-4 space-y-3">

                    {fees.map((fee) => {
                      const id = fee.fee_charge_id;

                      const selected =
                        selectedMonths.includes(id);

                      const status =
                        dueStatusConfig[fee.due_status] ||
                        dueStatusConfig.unknown;

                      const progress =
                        Number(fee.total_fee) > 0
                          ? Math.min(
                              100,
                              (
                                Number(fee.total_paid) /
                                Number(fee.total_fee)
                              ) * 100
                            )
                          : 0;

                      return (

                        <div
                          key={id}
                          className={`rounded-2xl border-2 p-4 transition ${
                            selected
                              ? "border-blue-400 bg-blue-50/30"
                              : "border-slate-200 bg-white"
                          }`}
                        >

                          {/* Month checkbox */}

                          <label className="flex cursor-pointer items-start gap-3">

                            <input
                              type="checkbox"
                              checked={selected}
                              disabled={formLocked}
                              onChange={() =>
                                toggleMonth(fee)
                              }
                              className="mt-1 h-5 w-5 shrink-0 accent-blue-600"
                            />

                            <div className="min-w-0 flex-1">

                              <div className="flex flex-wrap items-center justify-between gap-2">

                                <h4 className="font-bold text-slate-900">
                                  {formatMonth(
                                    fee.billing_month
                                  )}
                                </h4>

                                <span
                                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status.className}`}
                                >
                                  {status.label}
                                </span>

                              </div>

                              {fee.payment_status === "partial" && (

                                <span className="mt-1 inline-block text-xs font-medium text-orange-600">
                                  Partially Paid
                                </span>

                              )}

                            </div>

                          </label>

                          {/* Billing period */}

                          <div className="mt-4 space-y-2 text-xs text-slate-500">

                            <div className="flex items-center gap-2">

                              <CalendarDays size={15} />

                              <span>
                                Billing Period:{" "}
                                {formatDate(fee.period_start)}
                                {" — "}
                                {formatDate(fee.period_end)}
                              </span>

                            </div>

                            <div className="flex items-center gap-2">

                              <Clock size={15} />

                              <span>
                                Due Date:{" "}
                                {formatDate(fee.due_date)}
                              </span>

                            </div>

                            {fee.days_overdue > 0 && (

                              <p className="font-semibold text-red-600">
                                {fee.days_overdue} days overdue
                              </p>

                            )}

                          </div>

                          {/* Monthly fee breakdown */}

                          <div className="mt-4 grid grid-cols-3 gap-2 text-sm">

                            <div>
                              <p className="text-xs text-slate-500">
                                Total Fee
                              </p>

                              <p className="mt-1 font-semibold">
                                {formatCurrency(fee.total_fee)}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-slate-500">
                                Paid
                              </p>

                              <p className="mt-1 font-semibold text-emerald-600">
                                {formatCurrency(fee.total_paid)}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-slate-500">
                                Pending
                              </p>

                              <p className="mt-1 font-bold text-orange-600">
                                {formatCurrency(
                                  fee.pending_amount
                                )}
                              </p>
                            </div>

                          </div>

                          {/* Payment progress */}

                          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">

                            <div
                              className="h-full rounded-full bg-emerald-500 transition-all"
                              style={{
                                width: `${progress}%`,
                              }}
                            />

                          </div>

                          {/* Individual payment amount */}

                          {selected && (

                            <div className="mt-4 border-t border-slate-200 pt-4">

                              <label
                                htmlFor={`amount-${id}`}
                                className="mb-2 block text-sm font-semibold text-slate-700"
                              >
                                Payment Amount
                              </label>

                              <div className="flex items-center rounded-xl border border-slate-200 bg-white px-3 focus-within:border-blue-500">

                                <span className="font-semibold text-slate-400">
                                  ₹
                                </span>

                                <input
                                  id={`amount-${id}`}
                                  type="number"
                                  min="0.01"
                                  max={fee.pending_amount}
                                  step="0.01"
                                  required
                                  disabled={formLocked}
                                  value={amounts[id] || ""}
                                  onChange={(event) =>
                                    updateAmount(
                                      id,
                                      event.target.value
                                    )
                                  }
                                  className="w-full bg-transparent px-3 py-3 font-bold text-slate-900 outline-none"
                                />

                              </div>

                              <div className="mt-2 flex gap-2">

                                <button
                                  type="button"
                                  disabled={formLocked}
                                  onClick={() =>
                                    setFullPayment(fee)
                                  }
                                  className="min-h-11 rounded-xl bg-blue-100 px-3 text-sm font-semibold text-blue-700"
                                >
                                  Full Payment
                                </button>

                                <button
                                  type="button"
                                  disabled={formLocked}
                                  onClick={() =>
                                    setHalfPayment(fee)
                                  }
                                  className="min-h-11 rounded-xl bg-slate-100 px-3 text-sm font-semibold text-slate-600"
                                >
                                  Half Payment
                                </button>

                              </div>

                              {!isValidAmount(fee) && (

                                <p className="mt-2 text-xs text-red-600">
                                  Enter an amount between ₹0.01
                                  and{" "}
                                  {formatCurrency(
                                    fee.pending_amount
                                  )}.
                                </p>

                              )}

                            </div>

                          )}

                        </div>

                      );
                    })}

                  </div>

                </div>

{/* Actual payment date */}

<div>
  <label
    htmlFor="actual-payment-date"
    className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700"
  >
    <CalendarDays
      size={18}
      className="text-blue-600"
    />
    Actual Payment Date
    <span className="text-red-500">*</span>
  </label>

  <input
    id="actual-payment-date"
    type="date"
    required
    max={getTodayIST()}
    value={paymentDate}
    disabled={formLocked}
    onChange={(event) => {
      setPaymentDate(event.target.value);
      setError("");
    }}
    className="min-h-12 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:opacity-50"
  />

  <p className="mt-2 text-xs text-slate-500">
    Select the date on which the parent actually paid
    the fees, even if you are recording it today.
  </p>

  {paymentDate && paymentDate < getTodayIST() && (
    <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-100 bg-amber-50 p-3 text-xs text-amber-700">
      <Clock size={16} className="shrink-0" />

      <p>
        This payment will be recorded for{" "}
        <strong>{formatDate(paymentDate)}</strong>{" "}
        instead of today's date.
      </p>
    </div>
  )}

  {paymentDate && (
    <button
      type="button"
      disabled={formLocked}
      onClick={() => {
        setPaymentDate(getTodayIST());
        setError("");
      }}
      className="mt-2 text-xs font-semibold text-blue-600 hover:underline"
    >
      Use today's date
    </button>
  )}
</div>


                {/* Payment method */}

                <div>

                  <p className="mb-2 text-sm font-semibold text-slate-700">
                    Payment Method
                  </p>

                  <div className="grid grid-cols-2 gap-3">

                    {[
                      {
                        value: "cash",
                        label: "Cash",
                        icon: Banknote,
                      },
                      {
                        value: "online",
                        label: "Online / UPI",
                        icon: Smartphone,
                      },
                    ].map((method) => {
                      const Icon = method.icon;

                      return (

                        <button
                          type="button"
                          key={method.value}
                          disabled={formLocked}
                          aria-pressed={
                            paymentMethod === method.value
                          }
                          onClick={() =>
                            setPaymentMethod(method.value)
                          }
                          className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition ${
                            paymentMethod === method.value
                              ? "border-blue-500 bg-blue-50 text-blue-600"
                              : "border-slate-200 text-slate-500 hover:bg-slate-50"
                          }`}
                        >

                          <Icon size={25} />

                          <span className="text-sm font-semibold">
                            {method.label}
                          </span>

                        </button>

                      );
                    })}

                  </div>

                </div>

                {/* Optional notes */}

                <div>

                  <label
                    htmlFor="payment-notes"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Notes (Optional)
                  </label>

                  <textarea
                    id="payment-notes"
                    rows={3}
                    disabled={formLocked}
                    value={notes}
                    onChange={(event) =>
                      setNotes(event.target.value)
                    }
                    placeholder="Transaction ID or additional notes..."
                    className="w-full resize-none rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-blue-500"
                  />

                </div>

                {/* Final payment summary */}

                {/* <div className="space-y-3 rounded-2xl bg-slate-50 p-5">

                  <div className="flex justify-between text-sm">
<div className="flex justify-between text-sm">
  <span className="text-slate-500">
    Payment Date
  </span>

  <span className="font-semibold text-slate-900">
    {formatDate(paymentDate)}
  </span>
</div>
                    <span className="text-slate-500">
                      Selected Months
                    </span>

                    <span className="font-semibold">
                      {selectedMonths.length}
                    </span>

                  </div>

                  <div className="flex items-center justify-between">

                    <span className="font-semibold text-slate-700">
                      Total Payment
                    </span>

                    <span className="text-2xl font-bold text-emerald-600">
                      {formatCurrency(totalPayment)}
                    </span>

                  </div>

                  <div className="space-y-3 border-t border-slate-200 pt-3 text-sm">

                    <div className="flex justify-between">

                      <span className="text-slate-500">
                        Remaining Due
                      </span>

                      <span className="font-bold text-red-600">
                        {formatCurrency(remainingDue)}
                      </span>

                    </div>

                    <div className="flex justify-between">

                      <span className="text-slate-500">
                        Remaining Outstanding
                      </span>

                      <span className="font-bold text-orange-600">
                        {formatCurrency(remainingAmount)}
                      </span>

                    </div>

                  </div>

                </div> */}

{/* Final payment summary */}

<div className="space-y-3 rounded-2xl bg-slate-50 p-5">

  {/* Actual payment date */}
  <div className="flex justify-between text-sm">
    <span className="text-slate-500">
      Payment Date
    </span>

    <span className="font-semibold text-slate-900">
      {formatDate(paymentDate)}
    </span>
  </div>

  {/* Selected months */}
  <div className="flex justify-between text-sm">
    <span className="text-slate-500">
      Selected Months
    </span>

    <span className="font-semibold">
      {selectedMonths.length}
    </span>
  </div>

  {/* Total payment */}
  <div className="flex items-center justify-between">
    <span className="font-semibold text-slate-700">
      Total Payment
    </span>

    <span className="text-2xl font-bold text-emerald-600">
      {formatCurrency(totalPayment)}
    </span>
  </div>

  {/* Remaining balances */}
  <div className="space-y-3 border-t border-slate-200 pt-3 text-sm">

    <div className="flex justify-between">
      <span className="text-slate-500">
        Remaining Due
      </span>

      <span className="font-bold text-red-600">
        {formatCurrency(remainingDue)}
      </span>
    </div>

    <div className="flex justify-between">
      <span className="text-slate-500">
        Remaining Outstanding
      </span>

      <span className="font-bold text-orange-600">
        {formatCurrency(remainingAmount)}
      </span>
    </div>

  </div>

</div>


                <div className="sticky bottom-0 z-10 -mx-4 border-t border-slate-200 bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:-mx-6 sm:px-6">
                  <button
                    type="submit"
                   disabled={
  formLocked ||
  !isValidPayment ||
  !paymentDate ||
  paymentDate > getTodayIST()
}
                    className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={20} className="motion-safe:animate-spin" />
                        Recording payment…
                      </>
                    ) : (
                      <>
                        <Wallet size={20} className="shrink-0" />
                        Record {formatCurrency(totalPayment)}
                      </>
                    )}
                  </button>
                </div>

              </>

            )}

          </form>

        )}

      <Toast toast={toast} setToast={setToast} inDialog />
    </dialog>
  );
}
