"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  LoaderCircle,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useFeedbackState, useToast } from "@/app/components/ToastProvider";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [, setError] = useFeedbackState(true);
  const notify = useToast();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleLogin(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setError(error.message);
        return;
      }

      notify("Signed in successfully.");
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#f3f8f4] via-white to-[#edf7ef] p-4 sm:p-8">
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-8 size-72 rounded-full bg-emerald-100/70 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 right-0 size-96 rounded-full bg-green-100/70 blur-3xl" />

      <div className="ui-enter relative grid w-full max-w-5xl overflow-hidden rounded-[30px] border border-white/80 bg-white/90 shadow-[0_24px_80px_-32px_rgba(22,101,52,0.22)] backdrop-blur sm:min-h-[620px] lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative isolate flex flex-col justify-between overflow-hidden bg-gradient-to-br from-emerald-50 via-white to-green-100/80 p-6 sm:p-10 lg:p-12">
          <div aria-hidden="true" className="absolute -right-20 top-16 -z-10 size-64 rounded-full border border-emerald-200/70" />
          <div aria-hidden="true" className="absolute -right-10 top-26 -z-10 size-44 rounded-full border border-emerald-200/60" />

          <a href="/login" className="inline-flex w-fit items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600">
            <span className="grid size-11 place-items-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-200">
              <GraduationCap size={24} strokeWidth={2.2} />
            </span>
            <span>
              <span className="block text-lg font-extrabold tracking-tight text-slate-800">Tuition<span className="text-emerald-600">Pro</span></span>
              <span className="block text-xs font-medium text-slate-500">Tuition center management</span>
              <span className="mt-1 block text-[10px] font-medium tracking-wide text-slate-400">Made by MS</span>
            </span>
          </a>

          <div className="my-10 max-w-md sm:my-12 lg:my-0">
            <div className="login-float mb-7 inline-flex rounded-[26px] border border-white bg-white/80 p-5 text-emerald-700 shadow-xl shadow-emerald-900/5">
              <BookOpen size={42} strokeWidth={1.6} />
              <span className="ml-3 mt-1 flex items-start gap-1">
                <span className="mt-1 size-2 rounded-full bg-emerald-400" />
                <span className="mt-1 size-2 rounded-full bg-emerald-300" />
                <span className="mt-1 size-2 rounded-full bg-emerald-200" />
              </span>
            </div>

            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">A better way to teach</p>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-800 sm:text-4xl">
              Everything your tuition center needs, <span className="text-emerald-700">in one place.</span>
            </h1>
            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-600 sm:text-base">
              Keep student records, attendance, fees, and parent updates organized—so you can focus on learning.
            </p>

            <div className="mt-8 grid max-w-sm grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white bg-white/75 p-4 shadow-sm">
                <Users size={19} className="text-emerald-700" />
                <p className="mt-3 text-sm font-bold text-slate-800">Students</p>
                <p className="mt-1 text-xs text-slate-500">Keep every profile close</p>
              </div>
              <div className="rounded-2xl border border-white bg-white/75 p-4 shadow-sm">
                <ShieldCheck size={19} className="text-emerald-700" />
                <p className="mt-3 text-sm font-bold text-slate-800">Stay organized</p>
                <p className="mt-1 text-xs text-slate-500">A clear view of your center</p>
              </div>
            </div>
          </div>

          <p className="hidden text-xs text-slate-500 lg:block">Learn · Practice · Grow</p>
        </section>

        <section className="flex items-center justify-center p-6 sm:p-10 lg:p-12">
          <div className="w-full max-w-sm">
            <div className="mb-8">
              <p className="text-sm font-semibold text-emerald-700">Welcome back</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-800">Sign in to TuitionPro</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">Enter your administrator account details to continue.</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label htmlFor="login-email" className="mb-2 block text-sm font-semibold text-slate-700">Email address</label>
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="min-h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="mb-2 block text-sm font-semibold text-slate-700">Password</label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="min-h-12 w-full rounded-xl border border-slate-200 bg-white px-4 pr-12 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-xl text-slate-400 transition hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-emerald-600"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 px-4 text-sm font-semibold text-white shadow-lg shadow-emerald-200/80 transition hover:-translate-y-0.5 hover:from-emerald-700 hover:to-green-700 hover:shadow-emerald-200 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? (
                  <>
                    <LoaderCircle size={18} className="motion-safe:animate-spin" />
                    Signing in…
                  </>
                ) : (
                  <>
                    Sign in
                    <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-7 flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
              <ShieldCheck size={18} className="mt-0.5 shrink-0 text-emerald-700" />
              <p className="text-xs leading-5 text-slate-500">Your account is protected. Sign in with your administrator credentials to access the dashboard.</p>
            </div>

            <p className="mt-8 text-center text-xs text-slate-400">TuitionPro · Learn · Practice · Grow</p>
          </div>
        </section>
      </div>
    </main>
  );
}
