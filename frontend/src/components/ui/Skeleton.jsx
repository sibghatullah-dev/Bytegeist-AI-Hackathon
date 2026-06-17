export function Skeleton({ className = '', height, width }) {
  const style = {
    ...(height ? { height: typeof height === 'number' ? `${height}px` : height } : {}),
    ...(width ? { width: typeof width === 'number' ? `${width}px` : width } : {}),
  };
  return (
    <div
      className={`bg-white/40 dark:bg-white/5 animate-pulse rounded-xl ${className}`}
      style={style}
      aria-hidden="true"
    />
  );
}

export function SkeletonCard() {
  return (
    <div className="liquid-glass rounded-5xl p-8 shadow-glass-lg">
      <Skeleton height={24} width="60%" className="mb-4" />
      <Skeleton height={16} width="90%" className="mb-2" />
      <Skeleton height={16} width="80%" />
    </div>
  );
}
