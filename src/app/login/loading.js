export default function LoginLoading() {
  return (
    <div className="min-h-[calc(100vh-4.5rem)] bg-gradient-to-br from-emerald-50 via-white to-green-50 flex items-center justify-center px-4 py-6">
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-xl border border-emerald-100/80 overflow-hidden grid grid-cols-1 md:grid-cols-12 animate-pulse">
        <div className="md:col-span-5 bg-emerald-600/20 p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-300/60" />
            <div className="h-7 w-40 rounded-lg bg-emerald-300/60" />
            <div className="h-4 w-56 rounded bg-emerald-200/60" />
          </div>
          <div className="h-12 rounded-2xl bg-emerald-200/50" />
          <div className="h-4 w-44 rounded bg-emerald-200/60" />
        </div>
        <div className="md:col-span-7 p-8 space-y-4">
          <div className="h-11 rounded-xl bg-gray-100" />
          <div className="h-11 rounded-xl bg-gray-100" />
          <div className="h-11 rounded-xl bg-emerald-200/70" />
        </div>
      </div>
    </div>
  );
}