"use client";

import {
  Megaphone,
  CalendarDays,
  BookOpen,
  ClipboardList,
  Clock3,
  Pin,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
} from "lucide-react";

const categoryConfig = {
  general: {
    label: "General",
    icon: Megaphone,
    style: "bg-blue-100 text-blue-700",
  },
  holiday: {
    label: "Holiday",
    icon: CalendarDays,
    style: "bg-violet-100 text-violet-700",
  },
  exam: {
    label: "Exam",
    icon: BookOpen,
    style: "bg-rose-100 text-rose-700",
  },
  homework: {
    label: "Homework",
    icon: ClipboardList,
    style: "bg-emerald-100 text-emerald-700",
  },
  timing_change: {
    label: "Timing Change",
    icon: Clock3,
    style: "bg-orange-100 text-orange-700",
  },
};

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(
    value.length === 10
      ? `${value}T00:00:00+05:30`
      : value
  );

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

export default function NoticeCard({
  notice,
  today,
  onEdit,
  onDelete,
  onTogglePublish,
  busy = false,
}) {
  const category =
    categoryConfig[notice.category] ||
    categoryConfig.general;

  const Icon = category.icon;

  const isExpired =
    Boolean(notice.expires_at) &&
    notice.expires_at < today;

  const isScheduled =
    notice.is_published &&
    notice.published_at &&
    new Date(notice.published_at).getTime() > Date.now();

  const isVisible =
    notice.is_published &&
    !isExpired &&
    !isScheduled;

  const status = !notice.is_published
    ? "Draft"
    : isExpired
    ? "Expired"
    : isScheduled
    ? "Scheduled"
    : "Published";

  const statusStyle = isVisible
    ? "bg-emerald-100 text-emerald-700"
    : notice.is_published && isExpired
    ? "bg-red-100 text-red-700"
    : "bg-amber-100 text-amber-700";

  return (
    <article
      className={`flex h-full flex-col rounded-2xl border bg-white p-5 shadow-sm transition hover:shadow-md ${
        notice.is_important
          ? "border-amber-300"
          : "border-slate-200"
      }`}
    >
      {/* Notice heading */}

      <div className="flex items-start gap-3">

        <div
          className={`shrink-0 rounded-xl p-3 ${category.style}`}
        >
          <Icon size={22} />
        </div>

        <div className="min-w-0 flex-1">

          <h3 className="break-words text-lg font-bold text-slate-900">
            {notice.title}
          </h3>

          <p className="mt-1 text-xs font-medium text-slate-500">
            {category.label}
          </p>

        </div>

        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle}`}
        >
          {status}
        </span>

      </div>

      {/* Important notice indicator */}

      {notice.is_important && (
        <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600">

          <Pin size={14} />

          Important announcement

        </div>
      )}

      {/* Notice message */}

      <p className="mt-4 flex-1 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
        {notice.message}
      </p>

      {/* Notice dates */}

      <div className="mt-5 space-y-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">

        <div className="flex items-center justify-between gap-2">

          <span>Created</span>

          <span className="font-medium text-slate-700">
            {formatDate(notice.created_at)}
          </span>

        </div>

        {notice.is_published && (
          <div className="flex items-center justify-between gap-2">

            <span>Published</span>

            <span className="font-medium text-slate-700">
              {formatDate(notice.published_at)}
            </span>

          </div>
        )}

        <div className="flex items-center justify-between gap-2">

          <span>Expires</span>

          <span
            className={`font-medium ${
              isExpired
                ? "text-red-600"
                : "text-slate-700"
            }`}
          >
            {notice.expires_at
              ? formatDate(notice.expires_at)
              : "No expiry"}
          </span>

        </div>

      </div>

      {/* Parent visibility */}

      <div className="mt-4 flex items-center gap-2 text-xs">

        {isVisible ? (
          <>
            <Eye size={15} className="text-emerald-600" />

            <span className="font-medium text-emerald-600">
              Visible to parents
            </span>
          </>
        ) : (
          <>
            <EyeOff size={15} className="text-slate-400" />

            <span className="text-slate-500">
              Not visible to parents
            </span>
          </>
        )}

      </div>

      {/* Notice actions */}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">

        <button
          type="button"
          disabled={busy}
          onClick={() => onTogglePublish(notice)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
            notice.is_published
              ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
              : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
          }`}
        >
          {notice.is_published ? (
            <>
              <EyeOff size={15} />
              Unpublish
            </>
          ) : (
            <>
              <Eye size={15} />
              Publish
            </>
          )}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => onEdit(notice)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-100 disabled:opacity-50"
        >

          <Pencil size={15} />

          Edit

        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => onDelete(notice)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
        >

          <Trash2 size={15} />

          Delete

        </button>

      </div>

    </article>
  );
}