export default function Loading() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-12 space-y-6 animate-pulse">
      <div className="h-8 w-48 bg-base-300 rounded-lg" />
      <div className="h-4 w-80 bg-base-200 rounded" />
      <div className="h-64 w-full bg-base-200 rounded-2xl" />
    </div>
  );
}