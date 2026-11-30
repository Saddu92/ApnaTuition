"use client";

import Toast from "@/app/components/Toast";

import { useState, useRef } from "react";

import {
  X,
  Megaphone,
  CalendarDays,
  BookOpen,
  ClipboardList,
  Clock3,
  Pin,
  Send,
  FileText,
  Loader2,
  AlertCircle,
  Pencil,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

const supabase = createClient();

const categories = [
  {
    value: "general",
    label: "General",
    icon: Megaphone,
  },
  {
    value: "holiday",
    label: "Holiday",
    icon: CalendarDays,
  },
  {
    value: "exam",
    label: "Exam",
    icon: BookOpen,
  },
  {
    value: "homework",
    label: "Homework",
    icon: ClipboardList,
  },
  {
    value: "timing_change",
    label: "Timing Change",
    icon: Clock3,
  },
];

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

export default function NoticeModal({
  notice = null,
  onClose,
  onSuccess,
}) {
  const isEditing = Boolean(notice);

  // ================= FORM STATE =================

  const [form, setForm] = useState({
    title: notice?.title || "",
    message: notice?.message || "",
    category: notice?.category || "general",
    expires_at: notice?.expires_at || "",
    is_important: notice?.is_important || false,
  });

  const [loading, setLoading] = useState(false);

  const [saveMode, setSaveMode] = useState(null);

  const [error, setErrorMessage] = useState("");
  const [toast, setToast] = useState(null);

  function setError(message) {
    setErrorMessage(message);
    setToast(message ? { message, failed: true } : null);
  }

  const submitting = useRef(false);

  const today = getToday();

  // ================= HANDLE INPUT =================

  function handleChange(event) {
    const { name, value, type, checked } =
      event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox"
        ? checked
        : value,
    }));

    setError("");
  }

  function handleCategory(value) {
    setForm((previous) => ({
      ...previous,
      category: value,
    }));
  }

  // ================= VALIDATION =================

  function validateForm(publish) {
    if (!form.title.trim()) {
      return "Please enter a notice title.";
    }

    if (form.title.trim().length > 150) {
      return "Title cannot exceed 150 characters.";
    }

    if (!form.message.trim()) {
      return "Please enter the notice message.";
    }

    if (form.message.trim().length > 5000) {
      return "Message cannot exceed 5000 characters.";
    }

    const validCategory = categories.some(
      (category) =>
        category.value === form.category
    );

    if (!validCategory) {
      return "Please select a valid category.";
    }

    if (
      publish &&
      form.expires_at &&
      form.expires_at < today
    ) {
      return "Expiry date cannot be in the past when publishing.";
    }

    return null;
  }

  // ================= SAVE NOTICE =================

  async function handleSave(publish) {
    if (submitting.current) return;

    setError("");

    const validationError = validateForm(publish);

    if (validationError) {
      setError(validationError);
      return;
    }

    // Confirm changes that affect parent visibility.

    if (publish && !notice?.is_published) {
      const confirmed = window.confirm(
        "Publish this notice to all parents?"
      );

      if (!confirmed) return;
    }

    if (!publish && notice?.is_published) {
      const confirmed = window.confirm(
        "Save as draft and remove this notice from the parent portal?"
      );

      if (!confirmed) return;
    }

    submitting.current = true;

    setLoading(true);

    setSaveMode(publish ? "publish" : "draft");

    try {
      const payload = {
        title: form.title.trim(),

        message: form.message.trim(),

        category: form.category,

        expires_at: form.expires_at || null,

        is_important: form.is_important,

        is_published: publish,

        published_at: publish
          ? notice?.is_published &&
            notice?.published_at
            ? notice.published_at
            : new Date().toISOString()
          : null,
      };

      let response;

      if (isEditing) {
        // Update existing notice.

        response = await supabase
          .from("notices")
          .update(payload)
          .eq("id", notice.id)
          .select()
          .single();
      } else {
        // Create new notice.

        response = await supabase
          .from("notices")
          .insert(payload)
          .select()
          .single();
      }

      if (response.error) {
        throw response.error;
      }

      const successMessage = publish
        ? isEditing && notice.is_published
          ? "Notice updated successfully."
          : "Notice published successfully."
        : "Notice saved as draft.";

      onSuccess?.(
        response.data,
        successMessage
      );

    } catch (error) {
      console.error("Save notice error:", error);

      setError(
        error.message || "Unable to save notice."
      );

    } finally {
      submitting.current = false;

      setLoading(false);

      setSaveMode(null);
    }
  }

  // ================= MODAL CLOSE =================

  function handleClose() {
    if (submitting.current) return;

    onClose?.();
  }

  // ================= MODAL UI =================

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="notice-modal-title"
        className="ui-enter flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
      >

        {/* ================= HEADER ================= */}

        <header className="flex items-start justify-between gap-4 border-b border-slate-100 bg-gradient-to-r from-blue-50 to-indigo-50 p-5 sm:p-6">

          <div className="flex items-center gap-3">

            <div className="rounded-2xl bg-blue-100 p-3 text-blue-600">

              {isEditing ? (
                <Pencil size={25} />
              ) : (
                <Megaphone size={25} />
              )}

            </div>

            <div>

              <h2
                id="notice-modal-title"
                className="text-xl font-bold text-slate-900"
              >
                {isEditing
                  ? "Edit Notice"
                  : "Create New Notice"}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Share important updates with parents.
              </p>

            </div>

          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleClose}
            aria-label="Close notice modal"
            className="rounded-xl p-2 text-slate-500 transition hover:bg-white hover:text-slate-800 disabled:opacity-50"
          >

            <X size={22} />

          </button>

        </header>

        {/* ================= FORM BODY ================= */}

        <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">

          {/* Error message */}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >

              <AlertCircle
                size={20}
                className="shrink-0"
              />

              <p>{error}</p>

            </div>
          )}

          {/* Notice title */}

          <div>

            <label
              htmlFor="notice-title"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Notice Title
              <span className="text-red-500"> *</span>
            </label>

            <input
              id="notice-title"
              type="text"
              name="title"
              value={form.title}
              onChange={handleChange}
              maxLength={150}
              disabled={loading}
              placeholder="e.g. Tuition Holiday Notice"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-50"
            />

            <p className="mt-1 text-right text-xs text-slate-400">
              {form.title.length}/150
            </p>

          </div>

          {/* Category selection */}

          <div>

            <p className="mb-3 text-sm font-semibold text-slate-700">
              Category
              <span className="text-red-500"> *</span>
            </p>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">

              {categories.map((category) => {
                const Icon = category.icon;

                const selected =
                  form.category === category.value;

                return (
                  <button
                    key={category.value}
                    type="button"
                    disabled={loading}
                    aria-pressed={selected}
                    onClick={() =>
                      handleCategory(category.value)
                    }
                    className={`flex items-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition disabled:opacity-50 ${
                      selected
                        ? "border-blue-400 bg-blue-50 text-blue-700 ring-1 ring-blue-400"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >

                    <Icon size={18} />

                    {category.label}

                  </button>
                );
              })}

            </div>

          </div>

          {/* Notice message */}

          <div>

            <label
              htmlFor="notice-message"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Notice Message
              <span className="text-red-500"> *</span>
            </label>

            <textarea
              id="notice-message"
              name="message"
              value={form.message}
              onChange={handleChange}
              maxLength={5000}
              rows={6}
              disabled={loading}
              placeholder="Write your announcement here..."
              className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm leading-7 text-slate-800 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-50"
            />

            <p className="mt-1 text-right text-xs text-slate-400">
              {form.message.length}/5000 characters
            </p>

          </div>

          {/* Expiry date */}

          <div>

            <label
              htmlFor="notice-expiry"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Expiry Date

              <span className="ml-2 text-xs font-normal text-slate-400">
                Optional
              </span>

            </label>

            <div className="flex gap-2">

              <input
                id="notice-expiry"
                type="date"
                name="expires_at"
                value={form.expires_at}
                onChange={handleChange}
                disabled={loading}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
              />

              {form.expires_at && (

                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    setForm((previous) => ({
                      ...previous,
                      expires_at: "",
                    }))
                  }
                  className="rounded-xl bg-slate-100 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-200"
                >
                  Clear
                </button>

              )}

            </div>

            <p className="mt-2 text-xs leading-5 text-slate-500">
              Leave empty to keep the notice visible
              until you manually unpublish it.
            </p>

          </div>

          {/* Important notice checkbox */}

          <label
            className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
              form.is_important
                ? "border-amber-200 bg-amber-50"
                : "border-slate-200 bg-slate-50"
            }`}
          >

            <input
              type="checkbox"
              name="is_important"
              checked={form.is_important}
              onChange={handleChange}
              disabled={loading}
              className="mt-1 h-4 w-4 accent-amber-500"
            />

            <div className="flex-1">

              <p className="flex items-center gap-2 text-sm font-semibold text-slate-800">

                <Pin
                  size={16}
                  className="text-amber-600"
                />

                Mark as Important

              </p>

              <p className="mt-1 text-xs leading-5 text-slate-500">
                Important notices appear above regular
                announcements in the parent portal.
              </p>

            </div>

          </label>

          {/* Parent visibility information */}

          <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">

            <p className="text-xs leading-6 text-blue-700">

              Published notices are visible to all active
              students&apos; parents through their private
              portal links. Drafts remain visible only
              to the administrator.

            </p>

          </div>

        </div>

        {/* ================= FOOTER ================= */}

        <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 bg-slate-50 p-5 sm:p-6">

          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-200 disabled:opacity-50"
          >
            Cancel
          </button>

          {/* Save draft */}

          <button
            type="button"
            disabled={loading}
            onClick={() => handleSave(false)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
          >

            {loading && saveMode === "draft" ? (
              <Loader2
                size={17}
                className="motion-safe:animate-spin"
              />
            ) : (
              <FileText size={17} />
            )}

            {loading && saveMode === "draft"
              ? "Saving..."
              : "Save as Draft"}

          </button>

          {/* Publish notice */}

          <button
            type="button"
            disabled={loading}
            onClick={() => handleSave(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 disabled:opacity-50"
          >

            {loading && saveMode === "publish" ? (
              <Loader2
                size={17}
                className="motion-safe:animate-spin"
              />
            ) : (
              <Send size={17} />
            )}

            {loading && saveMode === "publish"
              ? "Saving..."
              : isEditing && notice.is_published
              ? "Update Notice"
              : "Publish Now"}

          </button>

        </footer>

        <Toast toast={toast} setToast={setToast} inDialog />
      </div>

    </div>
  );
}
