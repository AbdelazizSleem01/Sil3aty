"use client";

export default function AdminPageHeader({ icon: Icon, title, subtitle, actions }) {
  return (
    <div className="relative overflow-hidden bg-white rounded-2xl border border-gray-200/80 shadow-sm px-5 py-5 sm:px-6 sm:py-5 mb-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -end-12 w-40 h-40 rounded-full bg-emerald-500/10 blur-2xl"
      />
      <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {Icon && (
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 text-white shadow-md shadow-emerald-500/20 flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs sm:text-sm text-gray-500 mt-0.5 line-clamp-2">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}