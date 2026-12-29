export type PageSkeletonVariant =
  | 'directory'
  | 'tenant'
  | 'panel'
  | 'plans'
  | 'articles'
  | 'map'
  | 'default';

interface PageSkeletonProps {
  variant?: PageSkeletonVariant;
}

/**
 * Zero-CLS, layout-matching shimmer skeletons shown seamlessly during lazy
 * route transitions instead of jarring "در حال بارگذاری..." text banners.
 */
export function PageSkeleton({ variant = 'default' }: PageSkeletonProps) {
  if (variant === 'map') {
    return (
      <section
        id="kk-nearby-map"
        aria-busy="true"
        aria-label="آماده‌سازی نقشه و کسب‌وکارهای اطراف"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="kk-surface rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-2 flex-1 min-w-[200px]">
              <div className="kk-skeleton h-5 w-48 rounded-lg" />
              <div className="kk-skeleton h-3.5 w-72 max-w-full rounded-md" />
            </div>
            <div className="kk-skeleton h-10 w-36 rounded-xl shrink-0" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-8 kk-skeleton h-[300px] sm:h-[380px] rounded-xl" />
            <div className="lg:col-span-4 space-y-2.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/40"
                >
                  <div className="kk-skeleton w-14 h-14 rounded-lg shrink-0" />
                  <div className="flex-1 space-y-2 min-w-0">
                    <div className="kk-skeleton h-3.5 w-3/4 rounded-md" />
                    <div className="kk-skeleton h-3 w-1/2 rounded-md" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (variant === 'directory') {
    return (
      <div
        aria-busy="true"
        aria-label="آماده‌سازی فهرست کسب‌وکارها"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6"
      >
        <div className="space-y-2">
          <div className="kk-skeleton h-7 w-56 rounded-lg" />
          <div className="kk-skeleton h-4 w-80 max-w-full rounded-md" />
        </div>
        <div className="kk-surface rounded-2xl p-4 flex flex-wrap gap-3">
          <div className="kk-skeleton h-11 flex-1 min-w-[200px] rounded-xl" />
          <div className="kk-skeleton h-11 w-36 rounded-xl" />
          <div className="kk-skeleton h-11 w-32 rounded-xl" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="kk-surface rounded-2xl overflow-hidden">
              <div className="kk-skeleton aspect-[4/3] w-full" />
              <div className="p-3 sm:p-5 space-y-2.5">
                <div className="kk-skeleton h-3 w-2/3 rounded-md" />
                <div className="kk-skeleton h-4 w-4/5 rounded-md" />
                <div className="hidden sm:block kk-skeleton h-3 w-full rounded-md" />
                <div className="pt-2 flex justify-between gap-2">
                  <div className="kk-skeleton h-3 w-16 rounded-md" />
                  <div className="kk-skeleton h-3 w-20 rounded-md" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'tenant') {
    return (
      <div
        aria-busy="true"
        aria-label="آماده‌سازی صفحه کسب‌وکار"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6"
      >
        <div className="kk-surface rounded-2xl overflow-hidden">
          <div className="kk-skeleton h-44 sm:h-64 w-full" />
          <div className="p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="kk-skeleton w-14 h-14 sm:w-16 sm:h-16 rounded-2xl shrink-0" />
              <div className="space-y-2">
                <div className="kk-skeleton h-5 w-44 rounded-lg" />
                <div className="kk-skeleton h-3.5 w-64 max-w-full rounded-md" />
              </div>
            </div>
            <div className="kk-skeleton h-11 w-36 rounded-xl" />
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            <div className="kk-surface rounded-2xl p-5 space-y-3">
              <div className="kk-skeleton h-5 w-36 rounded-lg" />
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="kk-skeleton h-16 w-full rounded-xl" />
              ))}
            </div>
          </div>
          <div className="lg:col-span-4 space-y-4">
            <div className="kk-surface rounded-2xl p-5 space-y-3">
              <div className="kk-skeleton h-5 w-28 rounded-lg" />
              <div className="kk-skeleton h-32 w-full rounded-xl" />
              <div className="kk-skeleton h-11 w-full rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'panel') {
    return (
      <div
        aria-busy="true"
        aria-label="آماده‌سازی پنل"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="hidden lg:block lg:col-span-3">
            <div className="kk-surface rounded-2xl p-4 space-y-2.5">
              <div className="kk-skeleton h-10 w-full rounded-xl mb-3" />
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="kk-skeleton h-9 w-full rounded-lg" />
              ))}
            </div>
          </div>
          <div className="lg:col-span-9 space-y-5">
            <div className="space-y-2">
              <div className="kk-skeleton h-6 w-52 rounded-lg" />
              <div className="kk-skeleton h-3.5 w-72 max-w-full rounded-md" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="kk-surface rounded-2xl p-4 space-y-2">
                  <div className="kk-skeleton h-3 w-16 rounded-md" />
                  <div className="kk-skeleton h-6 w-24 rounded-lg" />
                </div>
              ))}
            </div>
            <div className="kk-surface rounded-2xl p-5 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="kk-skeleton h-14 w-full rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'plans') {
    return (
      <div
        aria-busy="true"
        aria-label="آماده‌سازی تعرفه‌ها و اشتراک‌ها"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8"
      >
        <div className="text-center space-y-3 max-w-xl mx-auto">
          <div className="kk-skeleton h-7 w-60 rounded-lg mx-auto" />
          <div className="kk-skeleton h-4 w-full rounded-md" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="kk-surface rounded-2xl p-6 space-y-4">
              <div className="kk-skeleton h-5 w-28 rounded-lg" />
              <div className="kk-skeleton h-8 w-40 rounded-lg" />
              <div className="space-y-2.5 pt-2">
                {Array.from({ length: 4 }).map((__, j) => (
                  <div key={j} className="kk-skeleton h-3.5 w-full rounded-md" />
                ))}
              </div>
              <div className="kk-skeleton h-11 w-full rounded-xl mt-2" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'articles') {
    return (
      <div
        aria-busy="true"
        aria-label="آماده‌سازی راهنما و مقالات"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6"
      >
        <div className="space-y-2">
          <div className="kk-skeleton h-7 w-52 rounded-lg" />
          <div className="kk-skeleton h-4 w-72 max-w-full rounded-md" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="kk-surface rounded-2xl overflow-hidden">
              <div className="kk-skeleton aspect-[16/10] w-full" />
              <div className="p-5 space-y-2.5">
                <div className="kk-skeleton h-4 w-4/5 rounded-md" />
                <div className="kk-skeleton h-3.5 w-full rounded-md" />
                <div className="kk-skeleton h-3.5 w-2/3 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      aria-busy="true"
      aria-label="آماده‌سازی صفحه"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6"
    >
      <div className="space-y-2.5">
        <div className="kk-skeleton h-7 w-56 rounded-lg" />
        <div className="kk-skeleton h-4 w-96 max-w-full rounded-md" />
      </div>
      <div className="kk-surface rounded-2xl p-6 space-y-4">
        <div className="kk-skeleton h-40 w-full rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="kk-skeleton h-24 rounded-xl" />
          <div className="kk-skeleton h-24 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
