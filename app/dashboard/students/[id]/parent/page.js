"use client";

import { useFeedbackState, useToast } from "@/app/components/ToastProvider";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";

import {
  ArrowLeft,
  Copy,
  ExternalLink,
  QrCode,
  RefreshCw,
  MessageCircle,
  Phone,
  ShieldCheck,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from "lucide-react";

import { createClient } from "../../../../../lib/supabase/client";
import { createWhatsAppLink } from "../../../../../lib/supabase/whatsapp";

const supabase = createClient();

export default function ParentLinkPage() {
  const params = useParams();
  const studentId = params.id;

  const [loading, setLoading] = useState(false);
  const [studentLoading, setStudentLoading] = useState(true);

  const [error, setError] = useFeedbackState(true);
  const notify = useToast();
  const [parentUrl, setParentUrl] = useState("");
  const [student, setStudent] = useState(null);
  const [copied, setCopied] = useState(false);

  // ================= FETCH STUDENT =================

  useEffect(() => {
    let cancelled = false;

    async function fetchStudent() {
      setStudentLoading(true);
      setError("");
      setStudent(null);
      setParentUrl("");

      try {
        const { data, error } = await supabase
          .from("students")
          .select(`
            id,
            full_name,
            parent_name,
            parent_phone,
            standard,
            is_active
          `)
          .eq("id", studentId)
          .single();

        if (error) throw error;

        if (!cancelled) {
          setStudent(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || "Could not load student details."
          );
        }
      } finally {
        if (!cancelled) {
          setStudentLoading(false);
        }
      }
    }

    if (studentId) {
      fetchStudent();
    }

    return () => {
      cancelled = true;
    };
  }, [studentId, setError]);

  // ================= GENERATE OR RETRIEVE LINK =================

  async function generateParentLink() {
    if (loading || !student?.is_active) return;

    setLoading(true);
    setError("");
    setCopied(false);

    try {
      const { data, error: rpcError } = await supabase.rpc(
        "get_or_create_parent_portal_token",
        {
          p_student_id: studentId,
        }
      );

      if (rpcError) throw rpcError;

      if (typeof data !== "string" || !data) {
        throw new Error(
          "The server did not return a valid parent token."
        );
      }

      const url = `${window.location.origin}/parent/${data}`;

      setParentUrl(url);
      notify("Parent portal link is ready.");

    } catch (err) {
      console.error("Parent link generation failed:", err.message);

      setError(
        err.message ||
          "Could not generate the parent link."
      );
    } finally {
      setLoading(false);
    }
  }

  // ================= COPY LINK =================

  async function copyParentLink() {
    try {
      await navigator.clipboard.writeText(parentUrl);
      setCopied(true);
      setError("");
      notify("Parent portal link copied.");
    } catch {
      setError(
        "Could not copy the link. Please copy it manually."
      );
    }
  }

  // ================= WHATSAPP MESSAGE =================

  function getWhatsAppLink() {
    if (!student || !parentUrl) return null;

    const message = `Dear ${student.parent_name || "Parent"},

We are pleased to share the private student portal for *${student.full_name}*.

You can now easily check your child's:

📅 Attendance records
💰 Tuition fee status
🧾 Payment history
📢 Notices and announcements
📊 Academic progress (once available)

*Access your child's portal:*
${parentUrl}

No login or password is required.

Please save this link for future use and keep it private for your child's security.

Thank you for your cooperation.

*TuitionPro*`;

    return createWhatsAppLink(
      student.parent_phone,
      message
    );
  }

  const whatsappLink = getWhatsAppLink();

  const isLocalLink =
    parentUrl &&
    /^(localhost|127\.0\.0\.1|\[::1\])$/.test(
      new URL(parentUrl).hostname
    );

  // ================= LOADING STATE =================

  if (studentLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 text-slate-500">
          <Loader2
            size={24}
            className="motion-safe:animate-spin text-indigo-600"
          />

          Loading student details...
        </div>
      </main>
    );
  }

  // ================= PAGE =================

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-8">

      <div className="mx-auto max-w-3xl space-y-6">

        {/* Back button */}

        <Link
          href={`/dashboard/students/${studentId}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-indigo-600"
        >
          <ArrowLeft size={17} />
          Back to Student Profile
        </Link>

        {/* Header */}

        <section className="rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700 p-7 text-white shadow-lg sm:p-9">

          <div className="flex items-center gap-4">

            <div className="rounded-2xl bg-white/15 p-4">
              <QrCode size={30} />
            </div>

            <div>

              <p className="text-sm text-indigo-100">
                Private Parent Access
              </p>

              <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
                Share Parent Portal
              </h1>

            </div>

          </div>

          <p className="mt-5 max-w-xl text-sm leading-6 text-indigo-100">
            Share a secure private link with the student's
            parent to access attendance, fees, notices
            and available academic records.
          </p>

        </section>

        {/* Student details */}

        {student && (

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">

            <div className="flex items-center gap-4">

              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-xl font-bold text-indigo-600">

                {student.full_name
                  .split(" ")
                  .map((word) => word[0])
                  .slice(0, 2)
                  .join("")}

              </div>

              <div>

                <h2 className="text-xl font-bold text-slate-900">
                  {student.full_name}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {student.standard || "Standard not set"}
                </p>

              </div>

            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">

              <div className="rounded-xl bg-slate-50 p-4">

                <p className="text-xs text-slate-500">
                  Parent / Guardian
                </p>

                <p className="mt-1 font-semibold text-slate-800">
                  {student.parent_name || "Not provided"}
                </p>

              </div>

              <div className="rounded-xl bg-slate-50 p-4">

                <p className="flex items-center gap-2 text-xs text-slate-500">
                  <Phone size={14} />
                  Registered Mobile Number
                </p>

                <p className="mt-1 font-semibold text-slate-800">
                  {student.parent_phone || "Not provided"}
                </p>

              </div>

            </div>

          </section>

        )}

        {/* Generate parent link */}

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">

          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
              <ShieldCheck size={24} />
            </div>

            <div>

              <h2 className="text-lg font-bold text-slate-900">
                Private Parent Link
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Secure access without login
              </p>

            </div>

          </div>

          <p className="mt-4 text-sm leading-6 text-slate-500">
            Retrieve the student's existing private link or
            generate one if it does not already exist.
            Previously shared active links will remain valid.
          </p>

          {student && !student.is_active && (

            <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
              This student is inactive. Parent portal access
              is unavailable.
            </div>

          )}

          <button
            type="button"
            onClick={generateParentLink}
            disabled={loading || !student?.is_active}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >

            {loading ? (
              <RefreshCw
                size={18}
                className="motion-safe:animate-spin"
              />
            ) : (
              <QrCode size={18} />
            )}

            {loading
              ? "Loading link..."
              : "Get Parent Portal Link"}

          </button>

          {/* Error message */}

          {error && (

            <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">

              <AlertCircle
                size={20}
                className="shrink-0"
              />

              {error}

            </div>

          )}

          {/* Generated link section */}

          {parentUrl && (

            <div className="mt-8 space-y-6 border-t border-slate-100 pt-7">

              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-700">

                <CheckCircle2 size={18} />

                Parent portal link is ready.

              </div>

              {/* QR code */}

              <div className="text-center">

                <p className="text-sm text-slate-500">
                  Parent portal for
                </p>

                <h3 className="mt-1 text-xl font-bold text-slate-900">
                  {student?.full_name}
                </h3>

                <div className="mx-auto mt-6 inline-block rounded-2xl border border-slate-200 bg-white p-4">

                  <QRCodeSVG
                    value={parentUrl}
                    size={220}
                    level="H"
                    marginSize={4}
                  />

                </div>

                <p className="mt-3 text-xs text-slate-500">
                  Scan this QR code with a phone camera.
                </p>

              </div>

              {/* Private link */}

              <div>

                <label
                  htmlFor="parent-link"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Private Parent Link
                </label>

                <input
                  id="parent-link"
                  readOnly
                  value={parentUrl}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700"
                />

              </div>

              {/* Localhost warning */}

              {isLocalLink && (

                <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">

                  <AlertCircle
                    size={20}
                    className="shrink-0"
                  />

                  <p>
                    This link uses localhost. Parents cannot
                    access it from their phones until the
                    application is publicly deployed.
                  </p>

                </div>

              )}

              {/* WhatsApp sharing */}

              {whatsappLink && !isLocalLink ? (

                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-4 font-semibold text-white transition hover:bg-emerald-700"
                >

                  <MessageCircle size={21} />

                  Send Parent Link via WhatsApp

                </a>

              ) : (

                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">

                  {!whatsappLink
                    ? "The registered parent mobile number is missing or invalid. Please update the student's details."
                    : "WhatsApp sharing will be available after public deployment."}

                </div>

              )}

              {/* Copy and test buttons */}

              <div className="grid gap-3 sm:grid-cols-2">

                <button
                  type="button"
                  onClick={copyParentLink}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-700"
                >

                  <Copy size={17} />

                  {copied ? "Copied!" : "Copy Parent Link"}

                </button>

                <a
                  href={parentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50"
                >

                  <ExternalLink size={17} />

                  Test Parent Page

                </a>

              </div>

              {/* Security information */}

              <div className="flex items-start gap-3 rounded-xl bg-blue-50 p-4 text-xs leading-6 text-blue-700">

                <ShieldCheck
                  size={20}
                  className="shrink-0"
                />

                <p>
                  Keep this link private. Anyone who has this
                  link can access the associated student's
                  parent portal. Share it only with the
                  authorized parent or guardian.
                </p>

              </div>

            </div>

          )}

        </section>

      </div>

    </main>
  );
}
