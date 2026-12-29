import { CSSProperties, memo, useState } from 'react';
import { ChevronDown, Info, MessageSquareText, Star } from 'lucide-react';
import { Appointment, ReviewItem, Tenant, User } from '@/src/types/contracts';
import { toPersianDigits } from '@/src/lib/booking';
import { validateReviewInput } from '@/src/lib/reviews';
import { isSafeImageSrc } from '@/src/components/ui/SafeImage';

interface TenantReviewsSectionProps {
  tenant: Tenant;
  users: User[];
  appointments: Appointment[];
  tenantReviews: ReviewItem[];
  ratingSummary: { average: number; count: number };
  currentUser: User | null;
  nounLabel: string;
  requireBookingForReview: string;
  afterBookingReviewHint: string;
  accentBtnStyle: CSSProperties;
  softThemeBtnStyle: CSSProperties;
  resolvedAccentHex: string;
  onRequireAuth: (message: string) => void;
  onSubmitReview?: (payload: {
    tenantId: string;
    appointmentId?: string;
    rating: number;
    comment: string;
  }) => boolean;
}

export const TenantReviewsSection = memo(function TenantReviewsSection({
  tenant,
  users,
  appointments,
  tenantReviews,
  ratingSummary,
  currentUser,
  nounLabel,
  requireBookingForReview,
  afterBookingReviewHint,
  accentBtnStyle,
  softThemeBtnStyle,
  resolvedAccentHex,
  onRequireAuth,
  onSubmitReview,
}: TenantReviewsSectionProps) {
  const [reviewsExpanded, setReviewsExpanded] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState(false);

  const eligibleCustomerBookings = currentUser
    ? appointments.filter(
        (a) =>
          a.tenantId === tenant.id &&
          a.customerId === currentUser.id &&
          a.status !== 'cancelled',
      )
    : [];
  const canReviewDirectly = Boolean(currentUser && eligibleCustomerBookings.length > 0 && onSubmitReview);

  const handleDirectReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess(false);
    if (!currentUser) {
      onRequireAuth(`برای ثبت نظر درباره ${tenant.name} وارد حساب کاربری خود شوید.`);
      return;
    }
    if (!onSubmitReview || eligibleCustomerBookings.length === 0) {
      setReviewError(requireBookingForReview);
      return;
    }
    const err = validateReviewInput(reviewRating, reviewComment);
    if (err) {
      setReviewError(err);
      return;
    }
    const latestBooking = [...eligibleCustomerBookings].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    )[0];
    const ok = onSubmitReview({
      tenantId: tenant.id,
      appointmentId: latestBooking?.id,
      rating: reviewRating,
      comment: reviewComment.trim(),
    });
    if (ok) {
      setReviewComment('');
      setReviewRating(5);
      setReviewSuccess(true);
    }
  };

  const visibleReviews = reviewsExpanded ? tenantReviews : tenantReviews.slice(0, 3);
  const starBuckets = [5, 4, 3, 2, 1].map((stars) => {
    const count = tenantReviews.filter((r) => Math.round(r.rating) === stars).length;
    const pct = tenantReviews.length > 0 ? Math.round((count / tenantReviews.length) * 100) : 0;
    return { stars, count, pct };
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
            style={softThemeBtnStyle}
          >
            <MessageSquareText className="w-4 h-4" />
          </span>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50">
            امتیاز و نظرات مشتریان تأییدشده
          </h2>
        </div>
        {ratingSummary.count > 0 && (
          <div className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-600 dark:text-amber-400 tabular-nums">
            <Star className="w-4 h-4 fill-amber-500 text-amber-600 dark:text-amber-400" />
            <span>{toPersianDigits(ratingSummary.average.toFixed(1).replace('.', '٫'))}</span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              ({toPersianDigits(ratingSummary.count)} نظر)
            </span>
          </div>
        )}
      </div>

      {/* Direct review form for logged-in customers with at least 1 booking */}
      {canReviewDirectly ? (
        <form
          onSubmit={handleDirectReviewSubmit}
          className="kk-surface rounded-2xl p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
              <MessageSquareText className="w-4 h-4 shrink-0" style={{ color: resolvedAccentHex }} />
              <span>تجربه خود را از {tenant.name} بنویسید</span>
            </div>
            <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="امتیاز از ۱ تا ۵">
              {[1, 2, 3, 4, 5].map((starValue) => (
                <button
                  key={starValue}
                  type="button"
                  onClick={() => setReviewRating(starValue)}
                  aria-label={`امتیاز ${toPersianDigits(starValue)} ستاره`}
                  aria-pressed={reviewRating === starValue}
                  className="p-0.5 cursor-pointer transition-transform hover:scale-110"
                >
                  <Star
                    className={`w-5 h-5 ${
                      starValue <= reviewRating
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300 dark:text-slate-600'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={2}
            value={reviewComment}
            onChange={(e) => {
              setReviewComment(e.target.value);
              if (reviewError) setReviewError('');
              if (reviewSuccess) setReviewSuccess(false);
            }}
            maxLength={500}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:border-[var(--kk-tenant-accent)] focus:outline-none resize-none"
          />

          {reviewError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{reviewError}</p>
          )}
          {reviewSuccess && (
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              نظر شما با موفقیت ثبت و در همین بخش نمایش داده شد.
            </p>
          )}

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              به‌عنوان مشتری دارای {nounLabel} ثبت‌شده نمایش داده می‌شود.
            </span>
            <button
              type="submit"
              style={accentBtnStyle}
              className="inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold hover:opacity-92 transition-opacity cursor-pointer whitespace-nowrap"
            >
              <span>ثبت نظر</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-xs text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5 flex-1 min-w-0">
            <Info className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
            <span className="min-w-0">
              {currentUser
                ? requireBookingForReview
                : `برای ثبت نظر درباره ${tenant.name} وارد حساب شوید (${nounLabel} قبلی لازم است).`}
            </span>
          </span>
          {!currentUser && (
            <button
              type="button"
              onClick={() =>
                onRequireAuth(`برای ثبت نظر و امتیازدهی درباره ${tenant.name} وارد حساب شوید.`)
              }
              style={softThemeBtnStyle}
              className="self-start sm:self-center shrink-0 inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-[11px] font-bold cursor-pointer whitespace-nowrap"
            >
              <span>ورود به حساب</span>
            </button>
          )}
        </div>
      )}

      {tenantReviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-xs text-slate-500 dark:text-slate-400">
          {afterBookingReviewHint}
        </div>
      ) : (
        <div className="kk-surface rounded-2xl overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
          {/* Rating distribution bar */}
          <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center bg-slate-50/60 dark:bg-slate-950/35">
            <div className="sm:col-span-4 text-center sm:text-right space-y-1">
              <div className="text-3xl font-black text-slate-900 dark:text-slate-50 tabular-nums">
                {toPersianDigits(ratingSummary.average.toFixed(1).replace('.', '٫'))}
                <span className="text-sm font-medium text-slate-500 dark:text-slate-400 mr-1">/ ۵</span>
              </div>
              <div className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < Math.round(ratingSummary.average) ? 'fill-amber-500' : 'opacity-25'
                    }`}
                  />
                ))}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                بر اساس {toPersianDigits(ratingSummary.count)} تجربه مشتری واقعی
              </div>
            </div>
            <div className="sm:col-span-8 space-y-1.5">
              {starBuckets.map((b) => (
                <div key={b.stars} className="flex items-center gap-2 text-[11px] tabular-nums">
                  <span className="w-10 text-slate-600 dark:text-slate-300 font-semibold whitespace-nowrap">
                    {toPersianDigits(b.stars)} ستاره
                  </span>
                  <div className="flex-1 h-2 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-400 transition-all"
                      style={{ width: `${b.pct}%` }}
                    />
                  </div>
                  <span className="w-6 text-left text-slate-500 dark:text-slate-400">
                    {toPersianDigits(b.count)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Individual reviews with circular avatars */}
          {visibleReviews.map((rev) => {
            const reviewer = users.find((u) => u.id === rev.customerId);
            const reviewerAvatar =
              reviewer?.avatarImage && isSafeImageSrc(reviewer.avatarImage)
                ? reviewer.avatarImage
                : '';
            const initials = rev.customerName.trim().slice(0, 1) || 'ک';
            return (
              <article key={rev.id} className="p-4 sm:p-5 space-y-2">
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {reviewerAvatar ? (
                      <img
                        src={reviewerAvatar}
                        alt={rev.customerName}
                        className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold border shrink-0"
                        style={softThemeBtnStyle}
                      >
                        {initials}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold leading-snug text-slate-900 dark:text-slate-100 break-words">
                        {rev.customerName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        مشتری تأییدشده
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 shrink-0">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < rev.rating ? 'fill-amber-500' : 'opacity-25'
                        }`}
                      />
                    ))}
                  </span>
                </div>
                <p className="text-xs leading-6 text-slate-700 dark:text-slate-300 pr-[46px] kk-prose-justify">
                  {rev.comment}
                </p>
              </article>
            );
          })}

          {tenantReviews.length > 3 && (
            <button
              type="button"
              onClick={() => setReviewsExpanded((v) => !v)}
              style={{ color: resolvedAccentHex }}
              className="w-full py-3 px-4 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
            >
              <span>
                {reviewsExpanded
                  ? 'بستن نظرات اضافی'
                  : `مشاهده ${toPersianDigits(tenantReviews.length - 3)} نظر بیشتر`}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  reviewsExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>
          )}
        </div>
      )}
    </div>
  );
});
