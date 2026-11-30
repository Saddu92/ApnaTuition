
export default function BookLoader({
  message = "Loading, please wait...",
  fullScreen = true,
}) {
  return (
    <div
      role="status"
      className={`flex flex-col items-center justify-center ${
        fullScreen
          ? "min-h-screen bg-slate-50"
          : "min-h-[350px]"
      }`}
    >
      <div className="loading-book" aria-hidden="true">
        <div className="book-cover" />

        <div className="book-left" />
        <div className="book-right" />

        <div className="book-page page-one" />
        <div className="book-page page-two" />
        <div className="book-page page-three" />
      </div>

      <h2 className="mt-8 text-2xl font-bold tracking-tight text-slate-900">
        Tuition<span className="text-emerald-600">Pro</span>
      </h2>

      <p className="mt-2 animate-pulse text-sm text-slate-500">
        {message}
      </p>
    </div>
  );
}
