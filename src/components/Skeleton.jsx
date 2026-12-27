export function SkeletonCard({ lines = 3, height }) {
  return (
    <div className="skeleton-card" style={height ? { minHeight: height } : undefined}>
      <div className="skeleton-line skeleton-title" />
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className="skeleton-line"
          style={{ width: idx === lines - 1 ? '60%' : '100%' }}
        />
      ))}
    </div>
  );
}

export function SkeletonGrid({ count = 6, lines = 3 }) {
  return (
    <div className="portal-grid" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: count }).map((_, idx) => (
        <SkeletonCard key={idx} lines={lines} />
      ))}
    </div>
  );
}
