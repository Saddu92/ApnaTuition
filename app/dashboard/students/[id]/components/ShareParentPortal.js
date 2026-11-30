"use client";

import { useFeedbackState, useToast } from "@/app/components/ToastProvider";

import { useState, useRef } from "react";

import {
  MessageCircle,
  Loader2,
  AlertCircle,
} from "lucide-react";

import { createClient } from "../../../../../lib/supabase/client";

import {
  createWhatsAppLink,
  normalizePhoneNumber,
} from "../../../../../lib/supabase/whatsapp";

export default function ShareParentPortal({ student }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useFeedbackState(true);
  const notify = useToast();
  const [fallbackLink, setFallbackLink] = useState("");

  const submitting = useRef(false);

  async function handleShare() {
    if (submitting.current) return;

    setError("");
    setFallbackLink("");

    // ================= VALIDATE STUDENT =================

    if (!student.is_active) {
      setError("This student is inactive.");
      return;
    }

    // ================= VALIDATE PHONE =================

    const phone = normalizePhoneNumber(
      student.parent_phone
    );

    if (!phone) {
      setError(
        "Please add a valid parent mobile number."
      );
      return;
    }

    // ================= VALIDATE APP URL =================

    const baseUrl = (
      process.env.NEXT_PUBLIC_APP_URL ||
      window.location.origin
    ).replace(/\/+$/, "");

    // let appUrl;

    // try {
    //   appUrl = new URL(baseUrl);

    //   if (
    //     appUrl.protocol !== "https:" ||
    //     ["localhost", "127.0.0.1", "[::1]"].includes(
    //       appUrl.hostname
    //     )
    //   ) {
    //     throw new Error("Invalid public URL");
    //   }
    // } catch {
    //   setError(
    //     "Deploy the application publicly before sharing parent links."
    //   );
    //   return;
    // }

    submitting.current = true;
    setLoading(true);

    // Open a tab immediately to avoid popup blockers
    // after the asynchronous Supabase request.

    const whatsappWindow = window.open(
      "about:blank",
      "_blank"
    );

    if (whatsappWindow) {
      whatsappWindow.opener = null;
    }

    try {
      const supabase = createClient();

      // ================= GET PRIVATE TOKEN =================

      const { data: token, error: rpcError } =
        await supabase.rpc(
          "get_or_create_parent_portal_token",
          {
            p_student_id: student.id,
          }
        );

      if (rpcError) throw rpcError;

      if (typeof token !== "string" || !token) {
        throw new Error(
          "Unable to retrieve the parent portal token."
        );
      }

      // ================= BUILD PRIVATE LINK =================

      const parentUrl =
        `${baseUrl}/parent/${encodeURIComponent(token)}`;

      // ================= WHATSAPP MESSAGE =================

      const message = `Dear ${student.parent_name || "Parent"},

You can now access the  student portal of Your Child *${student.full_name}*.

Through this portal, you can check:

📅 Attendance records
💰 Tuition fee status
🧾 Payment history
📢 Notices and announcements

*Access your child's portal:*
${parentUrl}

No login or password is required.

Please save this link for future use and keep it private.

Thank you for your cooperation.

*TuitionPro*`;

      // ================= CREATE WHATSAPP LINK =================

      const whatsappUrl = createWhatsAppLink(
        phone,
        message
      );

      if (!whatsappUrl) {
        throw new Error(
          "Unable to create WhatsApp sharing link."
        );
      }

      // ================= OPEN WHATSAPP =================

      if (whatsappWindow && !whatsappWindow.closed) {
        whatsappWindow.location.replace(whatsappUrl);
        notify("WhatsApp opened with the parent portal link.");
      } else {
        // Fallback if the browser blocks the popup.
        setFallbackLink(whatsappUrl);
        notify("WhatsApp link is ready to open.");
      }

    } catch (err) {
      if (whatsappWindow && !whatsappWindow.closed) {
        whatsappWindow.close();
      }

      setError(
        err.message ||
          "Unable to share the parent portal."
      );

    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">

      <button
        type="button"
        onClick={handleShare}
        disabled={loading || !student.is_active}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >

        {loading ? (
          <Loader2
            size={19}
            className="motion-safe:animate-spin"
          />
        ) : (
          <MessageCircle size={19} />
        )}

        {loading
          ? "Preparing link..."
          : "Share Parent Portal"}

      </button>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-600"
        >
          <AlertCircle
            size={16}
            className="shrink-0"
          />

          <span>{error}</span>
        </div>
      )}

      {fallbackLink && (
        <a
          href={fallbackLink}
          target="_blank"
          rel="noopener noreferrer"
          className="block text-sm font-semibold text-emerald-700 underline"
        >
          Continue to WhatsApp
        </a>
      )}

    </div>
  );
}
