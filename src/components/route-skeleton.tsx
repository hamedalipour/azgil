export function RouteSkeleton() {
  return (
    <div className="container-x space-y-8 py-8" aria-busy="true" aria-live="polite">
      <span className="sr-only">در حال بارگذاری صفحه…</span>

      <div className="grid gap-6 md:grid-cols-[1.05fr_1fr] md:items-center">
        <div className="space-y-4">
          <div className="skeleton h-4 w-24" />
          <div className="skeleton h-10 w-4/5" />
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-2/3" />
          <div className="skeleton h-11 w-40" />
        </div>
        <div className="skeleton aspect-[4/3] w-full" />
      </div>

      <div className="space-y-4">
        <div className="skeleton h-7 w-40" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-3">
              <div className="skeleton aspect-[4/5] w-full" />
              <div className="skeleton h-4 w-3/4" />
              <div className="skeleton h-4 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
