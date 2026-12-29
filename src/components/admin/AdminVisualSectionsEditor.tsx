import { memo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BookingBoardConfig,
  BookingBoardStory,
  HeroBookingScenarioRecord,
  HeroScenarioIconName,
  PlatformFeatureTabRecord,
  SiteConfig,
  SiteMediaSlotsConfig,
} from '@/src/types/contracts';
import {
  DEFAULT_BOOKING_BOARD_CONFIG,
  DEFAULT_HERO_SCENARIOS,
  DEFAULT_SITE_MEDIA_SLOTS,
  PLATFORM_FEATURE_TABS,
} from '@/src/data/landingContent';
import { VISUAL_MEDIA_LIBRARY } from '@/src/data/defaults';
import { processCategoryUploadFile } from '@/src/lib/categoryImage';
import { SafeImage } from '@/src/components/ui/SafeImage';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { toPersianDigits } from '@/src/lib/booking';

interface AdminVisualSectionsEditorProps {
  siteConfig: SiteConfig;
  onUpdateSiteConfig: (next: SiteConfig) => void;
}

type VisualSubTab = 'media_slots' | 'booking_board' | 'feature_tabs' | 'hero_scenarios';

const MEDIA_OPTIONS = VISUAL_MEDIA_LIBRARY.map((asset) => ({
  value: asset.value,
  label: `${asset.group}: ${asset.label.replace(/^[^:]+:\s*/, '')}`,
}));

const HERO_ICON_OPTIONS: { value: HeroScenarioIconName; label: string }[] = [
  { value: 'scissors', label: 'آرایشگاه / قیچی' },
  { value: 'sparkles', label: 'زیبایی / درخشش' },
  { value: 'gamepad', label: 'گیم‌نت / بازی' },
  { value: 'coffee', label: 'کافه / میز' },
  { value: 'wrench', label: 'تعمیرگاه / خودرو' },
];

function moveArrayItem<T>(list: T[], index: number, delta: -1 | 1): T[] {
  const next = index + delta;
  if (next < 0 || next >= list.length) return list;
  const copy = list.slice();
  const [item] = copy.splice(index, 1);
  copy.splice(next, 0, item);
  return copy;
}

function ImagePickerRow({
  label,
  value,
  onChange,
  onError,
  aspectClass = 'w-24 h-16',
}: {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  onError: (msg: string) => void;
  aspectClass?: string;
}) {
  const selectedFromLibrary = VISUAL_MEDIA_LIBRARY.some((a) => a.value === value)
    ? value
    : '';

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    onError('');
    try {
      const dataUrl = await processCategoryUploadFile(file);
      onChange(dataUrl);
    } catch (err) {
      onError(
        err instanceof Error && err.message
          ? err.message
          : 'بارگذاری تصویر انجام نشد.',
      );
    }
  };

  return (
    <div className="py-4 flex flex-col md:flex-row md:items-center gap-4">
      <div
        className={`${aspectClass} rounded-xl overflow-hidden bg-[#EBEFF6] dark:bg-slate-800 ring-1 ring-slate-900/10 dark:ring-white/10 shrink-0`}
      >
        {value ? (
          <SafeImage src={value} alt={label} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-400">
            <ImageIcon className="w-5 h-5" />
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0 space-y-2">
        <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{label}</div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
          <div className="sm:col-span-6">
            <SmartSelect
              compact
              searchable
              value={selectedFromLibrary}
              title={`انتخاب تصویر برای ${label}`}
              onChange={(val) => {
                if (val) onChange(val);
              }}
              options={MEDIA_OPTIONS}
            />
          </div>
          <div className="sm:col-span-3">
            <label className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer whitespace-nowrap">
              <Upload className="w-3.5 h-3.5" />
              <span>آپلود</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  void handleUpload(e.target.files?.[0]);
                  e.currentTarget.value = '';
                }}
              />
            </label>
          </div>
          <div className="sm:col-span-3">
            <input
              type="text"
              dir="ltr"
              aria-label={`آدرس تصویر ${label}`}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-[11px] font-mono-num text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Modular Admin CMS editor for visual assets, 3D booking pass showcase,
 * feature tabs, and hero booking preview scenarios.
 */
export const AdminVisualSectionsEditor = memo(function AdminVisualSectionsEditor({
  siteConfig,
  onUpdateSiteConfig,
}: AdminVisualSectionsEditorProps) {
  const [subTab, setSubTab] = useState<VisualSubTab>('media_slots');
  const [uploadError, setUploadError] = useState('');

  const mediaSlots: SiteMediaSlotsConfig = {
    ...DEFAULT_SITE_MEDIA_SLOTS,
    ...(siteConfig.mediaSlots ?? {}),
  };

  const bookingBoard: BookingBoardConfig = {
    ...DEFAULT_BOOKING_BOARD_CONFIG,
    ...(siteConfig.bookingBoard ?? {}),
    highlights:
      siteConfig.bookingBoard?.highlights && siteConfig.bookingBoard.highlights.length > 0
        ? siteConfig.bookingBoard.highlights
        : DEFAULT_BOOKING_BOARD_CONFIG.highlights,
    stories:
      siteConfig.bookingBoard?.stories && siteConfig.bookingBoard.stories.length > 0
        ? siteConfig.bookingBoard.stories
        : DEFAULT_BOOKING_BOARD_CONFIG.stories,
  };

  const featureTabs: PlatformFeatureTabRecord[] =
    siteConfig.featureTabs && siteConfig.featureTabs.length > 0
      ? siteConfig.featureTabs
      : PLATFORM_FEATURE_TABS.map((t) => ({ ...t, highlights: [...t.highlights] }));

  const heroScenarios: HeroBookingScenarioRecord[] =
    siteConfig.heroScenarios && siteConfig.heroScenarios.length > 0
      ? siteConfig.heroScenarios
      : DEFAULT_HERO_SCENARIOS.map((s) => ({ ...s, slots: s.slots.map((sl) => ({ ...sl })) }));

  const updateMediaSlot = (key: keyof SiteMediaSlotsConfig, value: string) => {
    onUpdateSiteConfig({
      ...siteConfig,
      mediaSlots: { ...mediaSlots, [key]: value },
    });
  };

  const updateBookingBoard = (next: BookingBoardConfig) => {
    onUpdateSiteConfig({ ...siteConfig, bookingBoard: next });
  };

  const updateFeatureTabs = (next: PlatformFeatureTabRecord[]) => {
    onUpdateSiteConfig({ ...siteConfig, featureTabs: next });
  };

  const updateHeroScenarios = (next: HeroBookingScenarioRecord[]) => {
    onUpdateSiteConfig({ ...siteConfig, heroScenarios: next });
  };

  return (
    <div className="space-y-5">
      {uploadError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/45 bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-xs font-semibold text-rose-800 dark:text-rose-200"
        >
          {uploadError}
        </div>
      )}

      {/* Sub-tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'media_slots', label: 'تصاویر کلیدی صفحات' },
            { id: 'booking_board', label: 'بلیت سه‌بعدی رزرو شفاف' },
            { id: 'feature_tabs', label: 'تب‌های امکانات (۷ بخش)' },
            { id: 'hero_scenarios', label: 'سناریوهای پیش‌نمایش هیرو' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap cursor-pointer border transition-colors ${
              subTab === tab.id
                ? 'bg-teal-700 dark:bg-teal-600 text-white border-teal-700 dark:border-teal-400'
                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-600'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. Key Page Media Slots */}
      {subTab === 'media_slots' && (
        <section className="kk-surface rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ImageIcon className="w-5 h-5 text-teal-700 dark:text-teal-300 shrink-0" />
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  تصاویر کلیدی صفحات سایت
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  از کتابخانه سه‌بعدی اختصاصی انتخاب کنید یا تصویر جدید بارگذاری نمایید.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateSiteConfig({
                  ...siteConfig,
                  mediaSlots: { ...DEFAULT_SITE_MEDIA_SLOTS },
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>بازگردانی پیش‌فرض</span>
            </button>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
            <ImagePickerRow
              label="پس‌زمینه هیرو در موبایل"
              value={mediaSlots.heroMobileBackdrop ?? ''}
              onChange={(val) => updateMediaSlot('heroMobileBackdrop', val)}
              onError={setUploadError}
            />
            <ImagePickerRow
              label="بنر بالای صفحه پلن‌ها و تعرفه‌ها"
              value={mediaSlots.plansBanner ?? ''}
              onChange={(val) => updateMediaSlot('plansBanner', val)}
              onError={setUploadError}
            />
            <ImagePickerRow
              label="تصویر صفحه تماس با ما و پشتیبانی"
              value={mediaSlots.contactStudio ?? ''}
              onChange={(val) => updateMediaSlot('contactStudio', val)}
              onError={setUploadError}
            />
            <ImagePickerRow
              label="تصویر صفحه ثبت کسب‌وکار"
              value={mediaSlots.registerVisual ?? ''}
              onChange={(val) => updateMediaSlot('registerVisual', val)}
              onError={setUploadError}
            />
          </div>
        </section>
      )}

      {/* 2. 3D Booking Board Config */}
      {subTab === 'booking_board' && (
        <section className="kk-surface rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-teal-700 dark:text-teal-300 shrink-0" />
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  تنظیمات بخش «تجربه رزرو شفاف» (بلیت سه‌بعدی)
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  متن‌ها، نشان‌های قفل و تایید، و کارت‌های چرخشی اصناف را ویرایش کنید.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                updateBookingBoard({
                  ...DEFAULT_BOOKING_BOARD_CONFIG,
                  highlights: [...DEFAULT_BOOKING_BOARD_CONFIG.highlights],
                  stories: DEFAULT_BOOKING_BOARD_CONFIG.stories.map((s) => ({
                    ...s,
                    busySlots: [...s.busySlots],
                  })),
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>بازگردانی پیش‌فرض</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">برچسب بالا</label>
              <input
                type="text"
                value={bookingBoard.eyebrow}
                onChange={(e) => updateBookingBoard({ ...bookingBoard, eyebrow: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">تیتر اصلی</label>
              <input
                type="text"
                value={bookingBoard.title}
                onChange={(e) => updateBookingBoard({ ...bookingBoard, title: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">توضیح کوتاه</label>
              <input
                type="text"
                value={bookingBoard.subtitle}
                onChange={(e) => updateBookingBoard({ ...bookingBoard, subtitle: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">متن نشان قفل</label>
              <input
                type="text"
                value={bookingBoard.lockBadgeLabel}
                onChange={(e) => updateBookingBoard({ ...bookingBoard, lockBadgeLabel: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">متن نشان تایید نهایی</label>
              <input
                type="text"
                value={bookingBoard.confirmedBadgeLabel}
                onChange={(e) => updateBookingBoard({ ...bookingBoard, confirmedBadgeLabel: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">متن دکمه فراخوان</label>
              <input
                type="text"
                value={bookingBoard.ctaLabel}
                onChange={(e) => updateBookingBoard({ ...bookingBoard, ctaLabel: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {/* 3 Bullet Highlights */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-100">۳ نکته کلیدی کنار بلیت</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[0, 1, 2].map((i) => (
                <input
                  key={i}
                  type="text"
                  aria-label={`نکته ${toPersianDigits(i + 1)}`}
                  value={bookingBoard.highlights[i] ?? ''}
                  onChange={(e) => {
                    const next = [...bookingBoard.highlights];
                    next[i] = e.target.value;
                    updateBookingBoard({ ...bookingBoard, highlights: next });
                  }}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                />
              ))}
            </div>
          </div>

          {/* Stories list */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                بلیت‌های نمایش‌داده‌شده ({toPersianDigits(bookingBoard.stories.length)})
              </div>
              <button
                type="button"
                onClick={() => {
                  const newStory: BookingBoardStory = {
                    id: `board-${Date.now()}`,
                    tag: 'صنف جدید',
                    businessName: 'نام کسب‌وکار نمونه',
                    serviceName: 'عنوان خدمت',
                    duration: '۴۵ دقیقه',
                    priceLabel: '۳۵۰٬۰۰۰ تومان',
                    dayLabel: 'امروز',
                    freeSlotTime: '۱۷:۰۰',
                    busySlots: ['۱۵:۳۰', '۱۸:۳۰'],
                    trackingCode: `KK-${Math.floor(1000 + Math.random() * 9000)}`,
                    imageUrl: VISUAL_MEDIA_LIBRARY[0].value,
                    imageAlt: 'بلیت رزرو آنلاین جدید',
                    accentColor: '#0F766E',
                    enabled: true,
                  };
                  updateBookingBoard({
                    ...bookingBoard,
                    stories: [...bookingBoard.stories, newStory],
                  });
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 text-white dark:text-slate-950 px-3 py-1.5 text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>افزودن بلیت</span>
              </button>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {bookingBoard.stories.map((st, idx) => (
                <div key={st.id} className={`py-4 space-y-3 ${st.enabled ? '' : 'opacity-60'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-teal-700 dark:text-teal-300">
                      بلیت {toPersianDigits(idx + 1)}: {st.tag}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateBookingBoard({
                            ...bookingBoard,
                            stories: bookingBoard.stories.map((item) =>
                              item.id === st.id ? { ...item, enabled: !item.enabled } : item,
                            ),
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {st.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>{st.enabled ? 'فعال' : 'مخفی'}</span>
                      </button>
                      {bookingBoard.stories.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateBookingBoard({
                              ...bookingBoard,
                              stories: bookingBoard.stories.filter((item) => item.id !== st.id),
                            })
                          }
                          aria-label="حذف بلیت"
                          className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <input
                      type="text"
                      aria-label="برچسب صنف"
                      value={st.tag}
                      onChange={(e) =>
                        updateBookingBoard({
                          ...bookingBoard,
                          stories: bookingBoard.stories.map((x) =>
                            x.id === st.id ? { ...x, tag: e.target.value } : x,
                          ),
                        })
                      }
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <input
                      type="text"
                      aria-label="نام کسب‌وکار"
                      value={st.businessName}
                      onChange={(e) =>
                        updateBookingBoard({
                          ...bookingBoard,
                          stories: bookingBoard.stories.map((x) =>
                            x.id === st.id ? { ...x, businessName: e.target.value } : x,
                          ),
                        })
                      }
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <input
                      type="text"
                      aria-label="نام خدمت"
                      value={st.serviceName}
                      onChange={(e) =>
                        updateBookingBoard({
                          ...bookingBoard,
                          stories: bookingBoard.stories.map((x) =>
                            x.id === st.id ? { ...x, serviceName: e.target.value } : x,
                          ),
                        })
                      }
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <input
                      type="text"
                      aria-label="قیمت نمایشی"
                      value={st.priceLabel}
                      onChange={(e) =>
                        updateBookingBoard({
                          ...bookingBoard,
                          stories: bookingBoard.stories.map((x) =>
                            x.id === st.id ? { ...x, priceLabel: e.target.value } : x,
                          ),
                        })
                      }
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <input
                      type="text"
                      aria-label="ساعت آزاد"
                      value={st.freeSlotTime}
                      onChange={(e) =>
                        updateBookingBoard({
                          ...bookingBoard,
                          stories: bookingBoard.stories.map((x) =>
                            x.id === st.id ? { ...x, freeSlotTime: e.target.value } : x,
                          ),
                        })
                      }
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono-num text-slate-900 dark:text-slate-100"
                    />
                    <input
                      type="text"
                      aria-label="مدت"
                      value={st.duration}
                      onChange={(e) =>
                        updateBookingBoard({
                          ...bookingBoard,
                          stories: bookingBoard.stories.map((x) =>
                            x.id === st.id ? { ...x, duration: e.target.value } : x,
                          ),
                        })
                      }
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <input
                      type="text"
                      aria-label="کد پیگیری نمونه"
                      dir="ltr"
                      value={st.trackingCode}
                      onChange={(e) =>
                        updateBookingBoard({
                          ...bookingBoard,
                          stories: bookingBoard.stories.map((x) =>
                            x.id === st.id ? { ...x, trackingCode: e.target.value } : x,
                          ),
                        })
                      }
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono-num text-slate-900 dark:text-slate-100"
                    />
                    <input
                      type="text"
                      aria-label="روز"
                      value={st.dayLabel}
                      onChange={(e) =>
                        updateBookingBoard({
                          ...bookingBoard,
                          stories: bookingBoard.stories.map((x) =>
                            x.id === st.id ? { ...x, dayLabel: e.target.value } : x,
                          ),
                        })
                      }
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <ImagePickerRow
                    label={`عکس روی بلیت ${st.tag}`}
                    value={st.imageUrl}
                    onChange={(val) =>
                      updateBookingBoard({
                        ...bookingBoard,
                        stories: bookingBoard.stories.map((x) =>
                          x.id === st.id ? { ...x, imageUrl: val } : x,
                        ),
                      })
                    }
                    onError={setUploadError}
                    aspectClass="w-20 h-14"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. Feature Tabs Editor */}
      {subTab === 'feature_tabs' && (
        <section className="kk-surface rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Layers className="w-5 h-5 text-teal-700 dark:text-teal-300 shrink-0" />
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  ویرایش تب‌های امکانات صفحه اصلی
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  ترتیب، فعال/مخفی بودن، متن‌ها و تصویر سه‌بعدی هر تب را مستقیماً مدیریت کنید.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                updateFeatureTabs(
                  PLATFORM_FEATURE_TABS.map((t) => ({ ...t, highlights: [...t.highlights] })),
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>بازگردانی پیش‌فرض</span>
            </button>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
            {featureTabs.map((tab, idx) => (
              <div key={tab.id} className={`py-4 space-y-3 ${tab.enabled ? '' : 'opacity-60'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-black text-teal-700 dark:text-teal-300">
                    {tab.orderLabel} · {tab.title}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => updateFeatureTabs(moveArrayItem(featureTabs, idx, -1))}
                      aria-label="بالا"
                      className="p-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === featureTabs.length - 1}
                      onClick={() => updateFeatureTabs(moveArrayItem(featureTabs, idx, 1))}
                      aria-label="پایین"
                      className="p-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateFeatureTabs(
                          featureTabs.map((item) =>
                            item.id === tab.id ? { ...item, enabled: !item.enabled } : item,
                          ),
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {tab.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{tab.enabled ? 'فعال' : 'مخفی'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    aria-label="عنوان تب"
                    value={tab.title}
                    onChange={(e) =>
                      updateFeatureTabs(
                        featureTabs.map((x) => (x.id === tab.id ? { ...x, title: e.target.value } : x)),
                      )
                    }
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-bold text-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="text"
                    aria-label="توضیح کوتاه تب"
                    value={tab.description}
                    onChange={(e) =>
                      updateFeatureTabs(
                        featureTabs.map((x) =>
                          x.id === tab.id ? { ...x, description: e.target.value } : x,
                        ),
                      )
                    }
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>

                <ImagePickerRow
                  label={`تصویر نمایشی تب ${tab.orderLabel}`}
                  value={tab.imageUrl ?? ''}
                  onChange={(val) =>
                    updateFeatureTabs(
                      featureTabs.map((x) => (x.id === tab.id ? { ...x, imageUrl: val } : x)),
                    )
                  }
                  onError={setUploadError}
                  aspectClass="w-20 h-14"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. Hero Scenarios Editor */}
      {subTab === 'hero_scenarios' && (
        <section className="kk-surface rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-teal-700 dark:text-teal-300 shrink-0" />
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  سناریوهای متحرک پیش‌نمایش هیرو
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  کارت‌های چرخشی سمت چپ هیرو را با عکس، قیمت و خدمت دلخواه شخصی‌سازی کنید.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                updateHeroScenarios(
                  DEFAULT_HERO_SCENARIOS.map((s) => ({ ...s, slots: s.slots.map((sl) => ({ ...sl })) })),
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>بازگردانی پیش‌فرض</span>
            </button>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
            {heroScenarios.map((sc) => {
              const isEnabled = sc.enabled !== false;
              return (
                <div key={sc.id} className={`py-4 space-y-3 ${isEnabled ? '' : 'opacity-60'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-teal-700 dark:text-teal-300">
                      {sc.businessName} · {sc.categoryLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateHeroScenarios(
                          heroScenarios.map((item) =>
                            item.id === sc.id ? { ...item, enabled: !isEnabled } : item,
                          ),
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {isEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{isEnabled ? 'فعال' : 'مخفی'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      aria-label="نام کسب‌وکار"
                      value={sc.businessName}
                      onChange={(e) =>
                        updateHeroScenarios(
                          heroScenarios.map((x) =>
                            x.id === sc.id ? { ...x, businessName: e.target.value } : x,
                          ),
                        )
                      }
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <input
                      type="text"
                      aria-label="نام خدمت"
                      value={sc.serviceName}
                      onChange={(e) =>
                        updateHeroScenarios(
                          heroScenarios.map((x) =>
                            x.id === sc.id ? { ...x, serviceName: e.target.value } : x,
                          ),
                        )
                      }
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <input
                      type="text"
                      aria-label="قیمت"
                      value={sc.priceLabel}
                      onChange={(e) =>
                        updateHeroScenarios(
                          heroScenarios.map((x) =>
                            x.id === sc.id ? { ...x, priceLabel: e.target.value } : x,
                          ),
                        )
                      }
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <input
                      type="text"
                      aria-label="مدت"
                      value={sc.duration}
                      onChange={(e) =>
                        updateHeroScenarios(
                          heroScenarios.map((x) =>
                            x.id === sc.id ? { ...x, duration: e.target.value } : x,
                          ),
                        )
                      }
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <input
                      type="text"
                      aria-label="روز"
                      value={sc.dayLabel}
                      onChange={(e) =>
                        updateHeroScenarios(
                          heroScenarios.map((x) =>
                            x.id === sc.id ? { ...x, dayLabel: e.target.value } : x,
                          ),
                        )
                      }
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <SmartSelect
                      compact
                      value={sc.icon}
                      title="آیکون سناریو"
                      onChange={(val) =>
                        updateHeroScenarios(
                          heroScenarios.map((x) =>
                            x.id === sc.id ? { ...x, icon: val as HeroScenarioIconName } : x,
                          ),
                        )
                      }
                      options={HERO_ICON_OPTIONS}
                    />
                  </div>

                  <ImagePickerRow
                    label={`تصویر سناریو ${sc.businessName}`}
                    value={sc.image}
                    onChange={(val) =>
                      updateHeroScenarios(
                        heroScenarios.map((x) => (x.id === sc.id ? { ...x, image: val } : x)),
                      )
                    }
                    onError={setUploadError}
                    aspectClass="w-20 h-14"
                  />
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
});
