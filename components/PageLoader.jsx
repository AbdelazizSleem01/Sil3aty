export default function PageLoader({
  variant = "page",
  label = "",
  fullHeight = true,
  className = "",
}) {
  if (variant === "grid") {
    return (
      <div className={`max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6 ${className}`}>
        <div className="flex items-center justify-between gap-4 animate-pulse">
          <div className="space-y-2">
            <div className="h-7 w-48 rounded-lg bg-gray-200/80" />
            <div className="h-4 w-72 rounded bg-gray-200/60" />
          </div>
          <div className="hidden sm:block h-10 w-64 rounded-xl bg-gray-200/70" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 animate-pulse">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-gray-200/80 bg-white p-3.5 space-y-3 shadow-2xs"
            >
              <div className="aspect-[4/4] w-full rounded-xl bg-gray-100" />
              <div className="space-y-2 px-1">
                <div className="h-4 w-4/5 rounded bg-gray-200/80" />
                <div className="h-3.5 w-1/2 rounded bg-gray-100" />
                <div className="h-9 w-full rounded-xl bg-gray-100 mt-2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "dashboard") {
    return (
      <div className={`p-5 sm:p-6 space-y-6 animate-pulse ${className}`}>
        <div className="h-20 rounded-2xl border border-gray-200/80 bg-white" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-2xl border border-gray-200/80 bg-white p-5 flex items-center justify-between"
            >
              <div className="space-y-2.5">
                <div className="h-3.5 w-24 rounded bg-gray-200/80" />
                <div className="h-7 w-16 rounded-lg bg-gray-200" />
              </div>
              <div className="w-11 h-11 rounded-xl bg-gray-100" />
            </div>
          ))}
        </div>
        <div className="h-80 rounded-2xl border border-gray-200/80 bg-white" />
      </div>
    );
  }

  return (
    <div
      className={`w-full flex flex-col items-center justify-center px-4 ${
        fullHeight ? "min-h-[60vh]" : "py-14"
      } ${className}`}
      role="status"
      aria-live="polite"
    >
      <div className="relative flex items-center justify-center">
        <div className="w-11 h-11 rounded-full border-[3px] border-gray-200 border-t-primary animate-spin" />
        <span className="absolute w-2 h-2 rounded-full bg-primary/70 animate-pulse" />
      </div>
      {label ? (
        <p className="mt-3.5 text-sm font-medium text-gray-500">{label}</p>
      ) : (
        <span className="sr-only">Loading...</span>
      )}
    </div>
  );
}