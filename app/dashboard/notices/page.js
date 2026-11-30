"use client";

import { useFeedbackState, useToast } from "@/app/components/ToastProvider";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";

import {
  ArrowLeft,
  Plus,
  Megaphone,
  CheckCircle2,
  FileText,
  Search,
  RefreshCw,
  Loader2,
  AlertCircle,
  CalendarX,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import NoticeCard from "../components/NoticeCard.js";
import NoticeModal from "./components/NoticeModal.js";

const supabase = createClient();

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

export default function NoticesPage() {

  // ================= STATES =================

  const [notices, setNotices] = useState([]);

  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");

  const [filter, setFilter] = useState("all");

  const [category, setCategory] = useState("all");

  const [error, setError] = useFeedbackState(true);

  const [success, setSuccess] = useFeedbackState();
  const notify = useToast();

  const [busy, setBusy] = useState(false);
  const [showModal, setShowModal] = useState(false);

const [selectedNotice, setSelectedNotice] =
  useState(null);

  const today = getToday();

  // ================= FETCH NOTICES =================

  const fetchNotices = useCallback(async (confirmRefresh = false) => {

    setLoading(true);
    setError("");

    try {

      const { data, error } = await supabase
        .from("notices")
        .select("*")
        .order("is_important", {
          ascending: false,
        })
        .order("created_at", {
          ascending: false,
        });

      if (error) throw error;

      setNotices(data || []);
      if (confirmRefresh) notify("Notices are up to date.");

    } catch (error) {

      console.error("Fetch notices error:", error);

      setError(
        error.message || "Unable to load notices."
      );

    } finally {

      setLoading(false);

    }

  }, [notify, setError]);

  useEffect(() => {

    fetchNotices();

  }, [fetchNotices]);

  // ================= PUBLISH / UNPUBLISH =================

  async function handleTogglePublish(notice) {

    if (busy) return;

    const nextPublished = !notice.is_published;

    if (
      nextPublished &&
      notice.expires_at &&
      notice.expires_at < today
    ) {
      setSuccess("");
      setError(
        "This notice has expired. Update its expiry date before publishing."
      );
      return;
    }

    const confirmed = window.confirm(
      nextPublished
        ? "Publish this notice to all parents?"
        : "Remove this notice from the parent portal?"
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {

      const { error } = await supabase
        .from("notices")
        .update({
          is_published: nextPublished,
          published_at: nextPublished
            ? new Date().toISOString()
            : null,
        })
        .eq("id", notice.id)
        .select("id")
        .single();

      if (error) throw error;

      setSuccess(
        nextPublished
          ? "Notice published successfully."
          : "Notice unpublished successfully."
      );

      await fetchNotices();

    } catch (error) {

      console.error("Publish notice error:", error);

      setError(
        error.message || "Unable to update notice."
      );

    } finally {

      setBusy(false);

    }

  }

  // ================= DELETE NOTICE =================

  async function handleDelete(notice) {

    if (busy) return;

    const confirmed = window.confirm(
      `Are you sure you want to permanently delete "${notice.title}"?`
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {

      const { error } = await supabase
        .from("notices")
        .delete()
        .eq("id", notice.id)
        .select("id")
        .single();

      if (error) throw error;

      setSuccess("Notice deleted successfully.");

      await fetchNotices();

    } catch (error) {

      console.error("Delete notice error:", error);

      setError(
        error.message || "Unable to delete notice."
      );

    } finally {

      setBusy(false);

    }

  }


  function handleCreate() {
  setError("");
  setSuccess("");
  setSelectedNotice(null);
  setShowModal(true);
}

function handleEdit(notice) {
  setError("");
  setSuccess("");
  setSelectedNotice(notice);
  setShowModal(true);
}

function handleCloseModal() {
  setShowModal(false);
  setSelectedNotice(null);
}

async function handleNoticeSuccess(
  savedNotice,
  message
) {
  setShowModal(false);
  setSelectedNotice(null);

  setSuccess(message);

  await fetchNotices();
}



  // ================= STATISTICS =================

  const totalNotices = notices.length;

  const expiredNotices = notices.filter(
    (notice) =>
      notice.is_published &&
      notice.expires_at &&
      notice.expires_at < today
  ).length;

  const publishedNotices = notices.filter(
    (notice) =>
      notice.is_published &&
      notice.published_at &&
      new Date(notice.published_at).getTime() <= Date.now() &&
      (
        !notice.expires_at ||
        notice.expires_at >= today
      )
  ).length;

  const draftNotices = notices.filter(
    (notice) => !notice.is_published
  ).length;

  const stats = [
    {
      title: "Total Notices",
      value: totalNotices,
      icon: Megaphone,
      gradient: "from-blue-50 to-sky-100",
      iconStyle: "bg-blue-100 text-blue-600",
    },
    {
      title: "Published",
      value: publishedNotices,
      icon: CheckCircle2,
      gradient: "from-emerald-50 to-teal-100",
      iconStyle: "bg-emerald-100 text-emerald-600",
    },
    {
      title: "Drafts",
      value: draftNotices,
      icon: FileText,
      gradient: "from-amber-50 to-orange-100",
      iconStyle: "bg-amber-100 text-amber-600",
    },
    {
      title: "Expired",
      value: expiredNotices,
      icon: CalendarX,
      gradient: "from-rose-50 to-red-100",
      iconStyle: "bg-red-100 text-red-600",
    },
  ];

  // ================= SEARCH AND FILTER =================

  const filteredNotices = notices.filter((notice) => {

    const query = search.trim().toLowerCase();

    const matchesSearch =
      notice.title.toLowerCase().includes(query) ||
      notice.message.toLowerCase().includes(query);

    const isExpired =
      Boolean(notice.expires_at) &&
      notice.expires_at < today;

    const isVisible =
      notice.is_published &&
      !isExpired &&
      notice.published_at &&
      new Date(notice.published_at).getTime() <= Date.now();

    const matchesStatus =
      filter === "all" ||
      (filter === "published" && isVisible) ||
      (filter === "draft" && !notice.is_published) ||
      (
        filter === "expired" &&
        notice.is_published &&
        isExpired
      );

    const matchesCategory =
      category === "all" ||
      notice.category === category;

    return (
      matchesSearch &&
      matchesStatus &&
      matchesCategory
    );

  });

  // ================= UI =================

  return (
    <main className="space-y-7">

      {/* Header */}

      <header className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-blue-600"
          >

            <ArrowLeft size={16} />

            Back to Dashboard

          </Link>

          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Notices & Announcements
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Keep students and parents informed about
            important tuition updates.
          </p>

        </div>

        <div className="flex items-center gap-3">

          <button
            type="button"
            disabled={loading || busy}
            onClick={() => fetchNotices(true)}
            className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
            aria-label="Refresh notices"
          >

            <RefreshCw
              size={19}
              className={loading ? "motion-safe:animate-spin" : ""}
            />

          </button>

          <button
            type="button"
            disabled={busy}
            onClick={handleCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 disabled:opacity-50"
          >

            <Plus size={19} />

            New Notice

          </button>

        </div>

      </header>

      {/* Error message */}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >

          <AlertCircle size={20} />

          {error}

        </div>
      )}

      {/* Success message */}

      {success && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
        >

          <CheckCircle2 size={20} />

          {success}

        </div>
      )}

      {/* Statistics cards */}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {stats.map((stat) => {

          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className={`rounded-2xl border border-white bg-gradient-to-br ${stat.gradient} p-5 shadow-sm`}
            >

              <div className="flex items-center justify-between">

                <p className="text-sm font-medium text-slate-600">
                  {stat.title}
                </p>

                <div className={`rounded-xl p-2.5 ${stat.iconStyle}`}>

                  <Icon size={22} />

                </div>

              </div>

              <p className="mt-3 text-3xl font-extrabold text-slate-900">
                {loading ? "—" : stat.value}
              </p>

            </div>
          );

        })}

      </section>

      {/* Search and filters */}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">

        <div className="flex flex-col gap-3 lg:flex-row">

          <div className="relative flex-1">

            <Search
              size={19}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search notices..."
              className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />

          </div>

          <select
            value={filter}
            onChange={(event) =>
              setFilter(event.target.value)
            }
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none"
          >

            <option value="all">All Statuses</option>

            <option value="published">Published</option>

            <option value="draft">Drafts</option>

            <option value="expired">Expired</option>

          </select>

          <select
            value={category}
            onChange={(event) =>
              setCategory(event.target.value)
            }
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none"
          >

            <option value="all">All Categories</option>

            <option value="general">General</option>

            <option value="holiday">Holiday</option>

            <option value="exam">Exam</option>

            <option value="homework">Homework</option>

            <option value="timing_change">
              Timing Change
            </option>

          </select>

        </div>

      </section>

      {/* Notices content */}

      {loading ? (

        <div className="flex flex-col items-center justify-center py-20">

          <Loader2
            size={32}
            className="motion-safe:animate-spin text-blue-600"
          />

          <p className="mt-4 text-sm text-slate-500">
            Loading notices...
          </p>

        </div>

      ) : error && notices.length === 0 ? (

        <div className="rounded-2xl border border-red-100 bg-white p-10 text-center">

          <p className="text-sm text-slate-600">
            Unable to display notices.
          </p>

          <button
            type="button"
            onClick={() => fetchNotices(true)}
            className="mt-4 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
          >
            Try Again
          </button>

        </div>

      ) : filteredNotices.length === 0 ? (

        <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white py-16">

          <div className="rounded-2xl bg-blue-50 p-5">

            <Megaphone
              size={36}
              className="text-blue-400"
            />

          </div>

          <h3 className="mt-4 text-lg font-semibold text-slate-800">
            No notices found
          </h3>

          <p className="mt-2 text-sm text-slate-500">

            {notices.length === 0
              ? "Create your first tuition announcement."
              : "Try changing your search or filters."}

          </p>

          {notices.length === 0 && (

            <button
              type="button"
              onClick={handleCreate}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white"
            >

              <Plus size={17} />

              Create Notice

            </button>

          )}

        </div>

      ) : (

        <section className="grid items-stretch gap-5 md:grid-cols-2 2xl:grid-cols-3">

          {filteredNotices.map((notice) => (

            <NoticeCard
              key={notice.id}
              notice={notice}
              today={today}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onTogglePublish={handleTogglePublish}
              busy={busy || showModal}
            />

          ))}

        </section>

      )}

      {/* Footer */}

      {!loading && (

        <p className="text-sm text-slate-400">
          Showing {filteredNotices.length} of{" "}
          {totalNotices} notices
        </p>

      )}
{showModal && (
  <NoticeModal
    key={selectedNotice?.id || "new-notice"}
    notice={selectedNotice}
    onClose={handleCloseModal}
    onSuccess={handleNoticeSuccess}
  />
)}
    </main>
  );
}
