export default function Loading() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-6 animate-pulse">
      <div className="h-8 w-56 bg-base-300 rounded-lg" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-base-200 p-4 space-y-3">
            <div className="h-48 w-full bg-base-300 rounded-xl" />
            <div className="h-4 w-3/4 bg-base-300 rounded" />
            <div className="h-4 w-1/2 bg-base-300 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}