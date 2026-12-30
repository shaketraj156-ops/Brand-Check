export function Skeleton({ className = '' }) {
  return (
    <span
      className={`block animate-pulse rounded-lg bg-brand-line motion-reduce:animate-none ${className}`}
    />
  );
}

/** Announces the wait once and hides the placeholder shapes from screen readers. */
export function LoadingRegion({ label, className = '', children }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className={className}>
        {children}
      </div>
    </div>
  );
}

export function SkeletonCards({ label, count = 3, className = 'space-y-3' }) {
  return (
    <LoadingRegion label={label} className={className}>
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="rounded-3xl border border-brand-line bg-white p-5 shadow-xs"
        >
          <Skeleton className="h-5 w-2/5" />
          <Skeleton className="mt-3 h-3 w-full" />
          <Skeleton className="mt-2 h-3 w-3/4" />
          <Skeleton className="mt-4 h-3 w-1/3" />
        </div>
      ))}
    </LoadingRegion>
  );
}

/** A figure that is still loading, unavailable (null) or known. */
export function StatValue({ loading, value }) {
  if (loading) {
    return (
      <>
        <span className="sr-only">Loading</span>
        <Skeleton className="h-8 w-12" />
      </>
    );
  }
  if (value === null || value === undefined) {
    return (
      <>
        <span aria-hidden="true">–</span>
        <span className="sr-only">Not available</span>
      </>
    );
  }
  return value;
}

export function PageSkeleton() {
  return (
    <LoadingRegion
      label="Loading page"
      className="mx-auto max-w-5xl space-y-6 pt-4"
    >
      <Skeleton className="h-8 w-64 max-w-full" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <Skeleton className="h-40 w-full rounded-3xl" />
      <Skeleton className="h-64 w-full rounded-3xl" />
    </LoadingRegion>
  );
}
