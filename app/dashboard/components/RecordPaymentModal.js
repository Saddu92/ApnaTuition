"use client";

import { useRef, useState } from "react";

import {
  X,
  Wallet,
  Banknote,
  Smartphone,
  Loader2,
  AlertCircle,
  CheckCircle2,
  MessageCircle,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

const supabase = createClient();

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

export default function RecordPaymentModal({
  student,
  onClose,
  onSuccess,
}) {
  const pendingAmount = Number(student.pending_amount || 0);

  const [amount, setAmount] = useState(
    String(pendingAmount)
  );

  const [paymentMethod, setPaymentMethod] =
    useState("cash");

  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [paymentResult, setPaymentResult] =
    useState(null);

  const submitting = useRef(false);

  const remainingAmount = Math.max(
    0,
    pendingAmount - Number(amount || 0)
  );

  // Save payment to Supabase
  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting.current || paymentResult) return;

    setError("");

    const paymentAmount = Number(amount);

    // Validate amount
    if (
      !Number.isFinite(paymentAmount) ||
      paymentAmount <= 0
    ) {
      setError("Please enter a valid payment amount.");
      return;
    }

    if (paymentAmount > pendingAmount) {
      setError(
        "Payment cannot exceed the outstanding balance."
      );
      return;
    }

    if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
      setError("Enter an amount with up to two decimal places.");
      return;
    }

    if (!student.fee_charge_id) {
      setError("Generate the monthly fee first.");
      return;
    }

    submitting.current = true;
    setLoading(true);

    try {
      const { data, error: rpcError } =
        await supabase.rpc("record_fee_payment", {
          p_fee_charge_id: student.fee_charge_id,
          p_amount: paymentAmount,
          p_payment_method: paymentMethod,
          p_notes: notes.trim() || null,
        });

      if (rpcError) throw rpcError;

      const result = data?.[0];

      if (!result) {
        throw new Error(
          "Payment response unavailable. Refresh records before retrying."
        );
      }

      setPaymentResult(result);

    } catch (error) {
      console.error("Record payment error:", error);

      setError(
        error.message || "Unable to confirm payment. Refresh records before retrying."
      );
    } finally {
      setLoading(false);
      submitting.current = false;
    }
  }

  // Generate WhatsApp confirmation link
  function getWhatsAppLink() {
    if (!paymentResult) return null;

    let phone = String(
      paymentResult.parent_phone || ""
    ).replace(/\D/g, "");

    // Normalize Indian phone numbers
    if (phone.length === 11 && phone.startsWith("0")) {
      phone = phone.slice(1);
    }

    if (phone.length === 10) {
      phone = `91${phone}`;
    }

    if (!/^91[6-9]\d{9}$/.test(phone)) {
      return null;
    }

    const billingMonth = paymentResult.billing_month
      ? new Date(
          `${paymentResult.billing_month}T00:00:00`
        ).toLocaleDateString("en-IN", {
          month: "long",
          year: "numeric",
        })
      : "Tuition";

    const paymentDate = new Date(
      paymentResult.payment_date
    ).toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
    });

    const message = `Dear Parent,

We have successfully received the tuition fee payment for *${paymentResult.student_name}*.

*Payment Details*

Month: ${billingMonth}
Amount Received: ${formatCurrency(paymentResult.amount_paid)}
Payment Method: ${paymentResult.payment_method === "cash" ? "Cash" : "Online"}
Payment Date: ${paymentDate}

Total Fee: ${formatCurrency(paymentResult.total_fee)}
Total Paid: ${formatCurrency(paymentResult.total_paid)}
Remaining Balance: ${formatCurrency(paymentResult.remaining_amount)}

Receipt No: ${paymentResult.receipt_number}

${
  Number(paymentResult.remaining_amount) === 0
    ? "Your tuition fees for this month are fully paid."
    : "The remaining balance is mentioned above."
}

Thank you for your payment and continued support!

Regards,
Tuition Administration`;

    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  }

  function handleDone() {
    onSuccess?.(paymentResult);
  }

  const whatsappLink = getWhatsAppLink();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-modal-title"
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white shadow-2xl"
      >

        {/* Modal header */}
        <div className="flex items-center justify-between border-b border-slate-100 p-6">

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
                Manage student fee payment
              </p>
            </div>

          </div>

          <button
            type="button"
            disabled={loading}
            onClick={paymentResult ? handleDone : onClose}
            aria-label="Close payment modal"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X size={22} />
          </button>

        </div>

        {paymentResult ? (

          /* Payment success screen */

          <div className="p-6">

            <div className="flex flex-col items-center text-center">

              <div className="rounded-full bg-emerald-100 p-5 text-emerald-600">
                <CheckCircle2 size={45} />
              </div>

              <h3 className="mt-4 text-xl font-bold text-slate-900">
                Payment Successful!
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Payment has been recorded successfully.
              </p>

              <h2 className="mt-5 text-4xl font-bold text-emerald-600">
                {formatCurrency(paymentResult.amount_paid)}
              </h2>

            </div>

            {/* Payment receipt summary */}

            <div className="mt-6 space-y-4 rounded-2xl bg-slate-50 p-5 text-sm">

              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Student</span>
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
                  Total Paid
                </span>

                <span className="font-semibold text-emerald-600">
                  {formatCurrency(paymentResult.total_paid)}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">
                  Remaining Balance
                </span>

                <span className="font-semibold text-orange-600">
                  {formatCurrency(paymentResult.remaining_amount)}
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

            {/* WhatsApp button */}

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
                Valid parent phone number not available.
                Payment is saved, but WhatsApp confirmation
                cannot be prepared.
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

        ) : (

          /* Payment form */

          <form onSubmit={handleSubmit} className="space-y-6 p-6">

            {/* Student information */}

            <div className="rounded-2xl border border-slate-200 p-4">
              <p className="text-xs font-medium uppercase text-slate-400">
                Student
              </p>

              <h3 className="mt-1 text-lg font-bold text-slate-900">
                {student.full_name}
              </h3>

              <p className="text-sm text-slate-500">
                Standard {student.standard || "—"}
              </p>
            </div>

            {/* Fee details */}

            <div className="space-y-3 rounded-2xl bg-slate-50 p-5">

              <div className="flex justify-between text-sm">
                <span className="text-slate-500">
                  Monthly Fee
                </span>

                <span className="font-semibold">
                  {formatCurrency(student.monthly_fee)}
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-slate-500">
                  Previously Paid
                </span>

                <span className="font-semibold text-emerald-600">
                  {formatCurrency(student.total_paid)}
                </span>
              </div>

              <div className="flex justify-between border-t border-slate-200 pt-3">
                <span className="font-semibold text-slate-700">
                  Outstanding Balance
                </span>

                <span className="text-lg font-bold text-orange-600">
                  {formatCurrency(pendingAmount)}
                </span>
              </div>

            </div>

            {/* Payment amount */}

            <div>
              <label
                htmlFor="payment-amount"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Payment Amount
              </label>

              <div className="flex items-center rounded-xl border border-slate-200 px-4 focus-within:border-blue-500">

                <span className="text-xl font-semibold text-slate-400">
                  ₹
                </span>

                <input
                  id="payment-amount"
                  type="number"
                  min="0.01"
                  max={pendingAmount}
                  step="0.01"
                  required
                  disabled={loading}
                  value={amount}
                  onChange={(event) =>
                    setAmount(event.target.value)
                  }
                  className="w-full bg-transparent px-3 py-3 text-xl font-semibold text-slate-900 outline-none"
                />

              </div>

              <div className="mt-2 flex gap-2">

                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    setAmount(String(pendingAmount))
                  }
                  className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-600"
                >
                  Full Payment
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    setAmount((pendingAmount / 2).toFixed(2))
                  }
                  className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600"
                >
                  Half Payment
                </button>

              </div>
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
                      disabled={loading}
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
                disabled={loading}
                value={notes}
                onChange={(event) =>
                  setNotes(event.target.value)
                }
                placeholder="Transaction ID or additional notes..."
                className="w-full resize-none rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-blue-500"
              />
            </div>

            {/* Remaining balance */}

            <div className="flex items-center justify-between rounded-xl bg-emerald-50 p-4">
              <span className="text-sm font-medium text-emerald-800">
                Remaining After Payment
              </span>

              <span className="text-lg font-bold text-emerald-700">
                {formatCurrency(remainingAmount)}
              </span>
            </div>

            {/* Error message */}

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"
              >
                <AlertCircle size={18} className="shrink-0" />
                {error}
              </div>
            )}

            {/* Submit button */}

            <button
              type="submit"
              disabled={
                loading ||
                !Number.isFinite(Number(amount)) ||
                Number(amount) <= 0 ||
                Number(amount) > pendingAmount
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-4 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  Recording Payment...
                </>
              ) : (
                <>
                  <Wallet size={20} />
                  Record {formatCurrency(amount)} Payment
                </>
              )}
            </button>

          </form>

        )}

      </div>
    </div>
  );
}