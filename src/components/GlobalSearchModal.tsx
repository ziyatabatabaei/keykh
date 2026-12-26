import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Command, MapPin, Search, Star, X } from 'lucide-react';
import { BusinessCategory, KeyKhalieDatabase } from '@/src/types/contracts';
import { toPersianDigits } from '@/src/lib/booking';
import { getTenantRatingSummary } from '@/src/lib/reviews';
import { SafeImage } from '@/src/components/SafeImage';
import { playUiSound } from '@/src/lib/soundEffects';

interface GlobalSearchModalProps {
  isOpen: boolean;
  db: KeyKhalieDatabase;
  onClose: () => void;
  onSelectTenant: (slug: string) => void;
  onViewAllResults: (query: string, categoryId?: string) => void;
}

export function GlobalSearchModal({
  isOpen,
  db,
  onClose,
  onSelectTenant,
  onViewAllResults,
}: GlobalSearchModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [query, setQuery] = useState('');
  const [selectedCatId, setSelectedCatId] = useState<string>('all');
  const [activeIndex, setActiveIndex] = useState(0);

  const activeCategories = useMemo<BusinessCategory[]>(
    () => db.categories.filter((c) => c.isActive),
    [db.categories],
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.tenants
      .filter((t) => {
        if (!t.isActive) return false;
        if (selectedCatId !== 'all' && t.categoryId !== selectedCatId) return false;
        if (!q) return true;
        const cat = db.categories.find((c) => c.id === t.categoryId);
        const tenantServices = db.services
          .filter((s) => s.tenantId === t.id && s.isActive)
          .map((s) => s.name);
        const haystack = [
          t.name,
          t.tagline,
          t.city,
          t.neighborhood,
          t.address,
          cat?.name ?? '',
          ...tenantServices,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .slice(0, 8);
  }, [db.categories, db.services, db.tenants, query, selectedCatId]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, selectedCatId, isOpen]);

  useEffect(() => {
    const targetBtn = itemRefs.current[activeIndex];
    if (targetBtn && typeof targetBtn.scrollIntoView === 'function') {
      targetBtn.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 40);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        playUiSound('close');
        onClose();
        return;
      }
      if (results.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => {
          const next = (prev + 1) % results.length;
          playUiSound('key', { stepIndex: next % 5 });
          return next;
        });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => {
          const next = (prev - 1 + results.length) % results.length;
          playUiSound('key', { stepIndex: next % 5 });
          return next;
        });
      } else if (e.key === 'Enter') {
        const chosen = results[activeIndex] ?? results[0];
        if (chosen) {
          e.preventDefault();
          playUiSound('tap');
          onSelectTenant(chosen.slug);
          onClose();
        }
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, onSelectTenant, results, activeIndex]);

  if (!isOpen || typeof document === 'undefined') return null;

  const handleCloseModal = () => {
    playUiSound('close');
    onClose();
  };

  return createPortal(
    <div
      className="kk-modal-backdrop fixed inset-0 z-[70] flex items-start justify-center bg-slate-950/65 backdrop-blur-xs pt-12 sm:pt-20 px-3 sm:px-4 pb-6"
      role="dialog"
      aria-modal="true"
      aria-label="جستجوی کسب‌وکارها و پالت دستورات"
      onClick={handleCloseModal}
    >
      <div
        className="kk-modal-pop kk-modal-beam kk-surface relative w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Command Search Bar */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-5 h-5 text-teal-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجوی سریع کسب‌وکار، صنف، شهر، محله یا خدمت..."
            aria-label="عبارت جستجو"
            className="flex-1 min-w-0 bg-transparent text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none py-1.5"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                playUiSound('tap');
                setQuery('');
              }}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 px-2 py-1 cursor-pointer whitespace-nowrap"
            >
              پاک کردن
            </button>
          )}
          <kbd
            dir="ltr"
            className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/80 px-2 py-1 text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300 shrink-0"
          >
            <Command className="w-3 h-3" aria-hidden="true" />
            <span>K</span>
          </kbd>
          <button
            type="button"
            onClick={handleCloseModal}
            aria-label="بستن جستجو"
            className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Category Filter Tabs */}
        <div className="flex items-center gap-1.5 px-4 py-2.5 overflow-x-auto kk-scrollbar-none border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-950/40">
          <button
            type="button"
            onClick={() => {
              playUiSound('switch');
              setSelectedCatId('all');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              selectedCatId === 'all'
                ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            همه
          </button>
          {activeCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                playUiSound('switch');
                setSelectedCatId(cat.id);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedCatId === cat.id
                  ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Live Keyboard-Navigable Search Results */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800" role="listbox">
          {results.length === 0 ? (
            <div className="py-12 px-6 text-center space-y-2">
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                کسب‌وکاری مطابق جستجوی شما پیدا نشد.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                عبارت کوتاه‌تری مثل «کافه»، «تهران»، «شیراز» یا «آرایشگاه» امتحان کنید.
              </p>
            </div>
          ) : (
            results.map((tenant, idx) => {
              const cat = db.categories.find((c) => c.id === tenant.categoryId);
              const rating = getTenantRatingSummary(db.reviews, tenant.id);
              const isHighlighted = idx === activeIndex;
              return (
                <button
                  key={tenant.id}
                  ref={(node) => {
                    itemRefs.current[idx] = node;
                  }}
                  type="button"
                  role="option"
                  aria-selected={isHighlighted}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    playUiSound('tap');
                    onSelectTenant(tenant.slug);
                    onClose();
                  }}
                  className={`w-full px-4 py-3 flex items-center gap-3.5 text-right transition-colors cursor-pointer group ${
                    isHighlighted
                      ? 'bg-teal-50/85 dark:bg-blue-950/45'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="w-14 h-14 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-800 shrink-0 border border-slate-200 dark:border-slate-700">
                    <SafeImage
                      src={tenant.logoImage || tenant.coverImage}
                      alt={tenant.name}
                      className="w-full h-full object-cover"
                      fallbackLabel={tenant.logoText}
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-bold truncate transition-colors ${
                          isHighlighted
                            ? 'text-teal-800 dark:text-blue-300'
                            : 'text-slate-900 dark:text-slate-50 group-hover:text-teal-700 dark:group-hover:text-blue-400'
                        }`}
                      >
                        {tenant.name}
                      </span>
                      {rating.count > 0 && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          <span>{toPersianDigits(rating.average.toFixed(1).replace('.', '٫'))}</span>
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{cat?.name ?? 'کسب‌وکار'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>
                          {tenant.city}، {tenant.neighborhood}
                        </span>
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                      {tenant.tagline}
                    </p>
                  </div>
                  <ArrowLeft
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      isHighlighted
                        ? 'text-teal-700 dark:text-blue-400 -translate-x-1'
                        : 'text-slate-400 group-hover:text-teal-700 dark:group-hover:text-blue-400 group-hover:-translate-x-0.5'
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>

        {/* Footer with Keyboard Legend + View All Action */}
        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2.5 text-slate-500 dark:text-slate-400 tabular-nums">
            <span>{toPersianDigits(results.length)} نتیجه</span>
            <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
            <span className="hidden sm:inline text-[11px]">↑↓ حرکت · ↵ انتخاب · Esc بستن</span>
          </div>
          <button
            type="button"
            onClick={() => {
              playUiSound('tap');
              onViewAllResults(query.trim(), selectedCatId !== 'all' ? selectedCatId : undefined);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 font-bold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer"
          >
            <span>مشاهده در صفحه همه کسب‌وکارها</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
