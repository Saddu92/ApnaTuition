"use client";

import {
  Megaphone,
  CalendarDays,
  BookOpen,
  ClipboardList,
  Clock3,
  Pin,
  AlertCircle,
  BellOff,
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
  if (!value) return "";

  const date = new Date(
    value.length === 10
      ? `${value}T00:00:00+05:30`
      : value
  );

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

export default function ParentNotices({
  notices = [],
  noticesError = false,
}) {
  return (
    <section className="space-y-5">

      {/* ================= SECTION HEADER ================= */}

      <div className="flex items-center gap-3">

        <div className="rounded-2xl bg-violet-100 p-3 text-violet-600">
          <Megaphone size={24} />
        </div>

        <div className="flex-1">

          <h2 className="text-xl font-bold text-slate-900">
            Notices & Announcements
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Latest updates from your tuition teacher.
          </p>

        </div>

        {!noticesError && (
          <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
            {notices.length} Notices
          </span>
        )}

      </div>

      {/* ================= ERROR STATE ================= */}

      {noticesError ? (

        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5">

          <AlertCircle
            size={22}
            className="shrink-0 text-amber-600"
          />

          <div>

            <h3 className="font-semibold text-amber-800">
              Unable to load notices
            </h3>

            <p className="mt-1 text-sm text-amber-700">
              Please refresh the page to try again.
            </p>

          </div>

        </div>

      ) : notices.length === 0 ? (

        /* ================= EMPTY STATE ================= */

        <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-12 text-center">

          <div className="rounded-2xl bg-slate-100 p-4">
            <BellOff
              size={30}
              className="text-slate-400"
            />
          </div>

          <h3 className="mt-4 font-semibold text-slate-800">
            No announcements right now
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            New notices from your teacher will appear here.
          </p>

        </div>

      ) : (

        /* ================= NOTICE LIST ================= */

        <div className="space-y-4">

          {notices.map((notice) => {

            const category =
              categoryConfig[notice.category] ||
              categoryConfig.general;

            const Icon = category.icon;

            return (
              <article
                key={notice.id}
                className={`rounded-2xl border p-5 shadow-sm ${
                  notice.is_important
                    ? "border-amber-200 bg-amber-50/50"
                    : "border-slate-200 bg-white"
                }`}
              >

                {/* Important notice */}

                {notice.is_important && (

                  <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-700">

                    <Pin size={15} />

                    Important Announcement

                  </div>

                )}

                {/* Notice heading */}

                <div className="flex items-start gap-3">

                  <div
                    className={`shrink-0 rounded-xl p-3 ${category.style}`}
                  >
                    <Icon size={21} />
                  </div>

                  <div className="min-w-0 flex-1">

                    <h3 className="break-words text-lg font-bold text-slate-900">
                      {notice.title}
                    </h3>

                    <div className="mt-2 flex flex-wrap items-center gap-2">

                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${category.style}`}
                      >
                        {category.label}
                      </span>

                      <span className="text-xs text-slate-500">
                        {formatDate(notice.published_at)}
                      </span>

                    </div>

                  </div>

                </div>

                {/* Notice message */}

                <p className="mt-5 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
                  {notice.message}
                </p>

                {/* Expiry information */}

                {notice.expires_at && (

                  <div className="mt-5 flex items-center gap-2 border-t border-slate-200/70 pt-3 text-xs text-slate-500">

                    <CalendarDays size={14} />

                    Visible until{" "}
                    {formatDate(notice.expires_at)}

                  </div>

                )}

              </article>
            );
          })}

        </div>

      )}

    </section>
  );
}