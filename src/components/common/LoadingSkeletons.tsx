export function JobCardSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2 flex-1">
          <div className="h-4 w-24 rounded-full bg-slate-200" />
          <div className="h-5 w-4/5 rounded-lg bg-slate-200" />
          <div className="h-4 w-1/2 rounded-lg bg-slate-100" />
        </div>
        <div className="h-11 w-11 shrink-0 rounded-xl bg-slate-200" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <div className="h-4 rounded bg-slate-100" />
        <div className="h-4 rounded bg-slate-100" />
        <div className="h-4 rounded bg-slate-100" />
        <div className="h-4 rounded bg-slate-100" />
      </div>
      <div className="mt-5 flex items-center gap-2 pt-3 border-t border-slate-100">
        <div className="h-10 flex-1 rounded-xl bg-slate-200" />
        <div className="h-10 flex-1 rounded-xl bg-slate-100" />
      </div>
    </div>
  );
}

export function JobGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <JobCardSkeleton key={idx} />
      ))}
    </div>
  );
}
