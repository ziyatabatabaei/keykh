import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RotateCcw,
  Route,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  MobileNavActionType,
  MobileNavIconName,
  MobileNavItem,
  MobileNavRoleKey,
  RoadmapConfig,
  RoadmapIconName,
  RoadmapStepRecord,
  SiteConfig,
} from '@/src/types/contracts';
import {
  DEFAULT_MOBILE_NAV,
  DEFAULT_MOBILE_NAV_BY_ROLE,
  DEFAULT_ROADMAP_CONFIG,
} from '@/src/data/landingContent';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { SafeImage } from '@/src/components/ui/SafeImage';
import { resolveRoadmapStepImage, VISUAL_MEDIA_LIBRARY } from '@/src/data/defaults';
import { processCategoryUploadFile } from '@/src/lib/categoryImage';
import { toPersianDigits } from '@/src/lib/booking';

interface AdminMenusAndRoadmapEditorProps {
  siteConfig: SiteConfig;
  onUpdateSiteConfig: (siteConfig: SiteConfig) => void;
}

const MOBILE_ROLE_TABS: { key: MobileNavRoleKey; label: string; hint: string }[] = [
  { key: 'guest', label: 'مهمان', hint: 'کاربرانی که هنوز وارد حساب کاربری نشده‌اند.' },
  { key: 'customer', label: 'مشتری', hint: 'مشتریان واردشده برای پیگیری نوبت‌ها و محبوب‌ها.' },
  { key: 'manager', label: 'مدیر کسب‌وکار', hint: 'مدیران برای دسترسی سریع به نوبت‌ها و برنامه امروز.' },
  { key: 'admin', label: 'ادمین کل', hint: 'ادمین برای پرش سریع به داشبورد، کاربران، تیکت‌ها و ظاهر.' },
];

const MOBILE_ICON_OPTIONS: { value: MobileNavIconName; label: string }[] = [
  { value: 'home', label: 'خانه' },
  { value: 'store', label: 'کسب‌وکارها / فروشگاه' },
  { value: 'map-pin', label: 'نقشه / مکان' },
  { value: 'calendar-check', label: 'نوبت‌ها / تقویم' },
  { value: 'clock', label: 'امروز / ساعت' },
  { value: 'search', label: 'جستجو' },
  { value: 'heart', label: 'محبوب‌ها / علاقه‌مندی' },
  { value: 'settings', label: 'مدیریت / تنظیمات' },
  { value: 'layout-grid', label: 'داشبورد / شبکه' },
  { value: 'users', label: 'کاربران' },
  { value: 'ticket', label: 'تیکت‌ها' },
  { value: 'phone', label: 'تماس / تلفن' },
  { value: 'life-buoy', label: 'پشتیبانی / تیکت' },
  { value: 'user', label: 'پروفایل / حساب' },
  { value: 'sparkles', label: 'ویژه / ظاهر' },
  { value: 'compass', label: 'قطب‌نما / راهنما' },
];

const MOBILE_ACTION_OPTIONS: { value: MobileNavActionType; label: string }[] = [
  { value: 'view', label: 'صفحه داخلی' },
  { value: 'search', label: 'پاپ‌آپ جستجوی کسب‌وکار' },
  { value: 'map', label: 'نقشه اطراف' },
  { value: 'panel_or_auth', label: 'پنل کاربری / ورود' },
  { value: 'customer_tab', label: 'تب پنل مشتری (appointments / favorites)' },
  { value: 'manager_page', label: 'تب پنل مدیر (overview / appointments / ...)' },
  { value: 'quick_today', label: 'برنامه سریع امروز مدیر' },
  { value: 'admin_tab', label: 'تب پنل ادمین (overview / users / tickets / cms)' },
  { value: 'ticket', label: 'تیکت پشتیبانی مدیر' },
  { value: 'custom_page', label: 'برگه سفارشی' },
  { value: 'scroll_section', label: 'پرش به بخش صفحه اصلی' },
];

const ROADMAP_ICON_OPTIONS: { value: RoadmapIconName; label: string }[] = [
  { value: 'map-pin', label: 'مکان / نقشه' },
  { value: 'scissors', label: 'خدمات / قیچی' },
  { value: 'calendar-check', label: 'تقویم و ساعت' },
  { value: 'check-circle', label: 'تایید نهایی' },
  { value: 'sparkles', label: 'درخشش / ویژه' },
  { value: 'bell', label: 'یادآور / پیامک' },
  { value: 'compass', label: 'مسیر / راهنما' },
  { value: 'star', label: 'امتیاز / کیفیت' },
];

function moveItem<T>(list: T[], index: number, direction: -1 | 1): T[] {
  const nextIdx = index + direction;
  if (nextIdx < 0 || nextIdx >= list.length) return list;
  const copy = list.slice();
  const [item] = copy.splice(index, 1);
  copy.splice(nextIdx, 0, item);
  return copy;
}

const STEP_IMAGE_OPTIONS = [
  { value: '__auto__', label: 'خودکار هوشمند بر اساس موضوع قدم' },
  ...VISUAL_MEDIA_LIBRARY.map((a) => ({
    value: a.value,
    label: `${a.group}: ${a.label.replace(/^[^:]+:\s*/, '')}`,
  })),
];

export function AdminMenusAndRoadmapEditor({
  siteConfig,
  onUpdateSiteConfig,
}: AdminMenusAndRoadmapEditorProps) {
  // --- Mobile Bottom Tab Bar State (All 4 Roles) ---
  const [activeMobileRole, setActiveMobileRole] = useState<MobileNavRoleKey>('guest');

  const resolvedMobileNavByRole = {
    guest:
      siteConfig.mobileNavByRole?.guest && siteConfig.mobileNavByRole.guest.length > 0
        ? siteConfig.mobileNavByRole.guest
        : siteConfig.mobileNav && siteConfig.mobileNav.length > 0
          ? siteConfig.mobileNav
          : DEFAULT_MOBILE_NAV_BY_ROLE.guest,
    customer:
      siteConfig.mobileNavByRole?.customer && siteConfig.mobileNavByRole.customer.length > 0
        ? siteConfig.mobileNavByRole.customer
        : DEFAULT_MOBILE_NAV_BY_ROLE.customer,
    manager:
      siteConfig.mobileNavByRole?.manager && siteConfig.mobileNavByRole.manager.length > 0
        ? siteConfig.mobileNavByRole.manager
        : DEFAULT_MOBILE_NAV_BY_ROLE.manager,
    admin:
      siteConfig.mobileNavByRole?.admin && siteConfig.mobileNavByRole.admin.length > 0
        ? siteConfig.mobileNavByRole.admin
        : DEFAULT_MOBILE_NAV_BY_ROLE.admin,
  };

  const mobileNav = resolvedMobileNavByRole[activeMobileRole];
  const visibleMobileCount = mobileNav.filter((i) => i.isVisible).length;
  const activeRoleMeta =
    MOBILE_ROLE_TABS.find((t) => t.key === activeMobileRole) ?? MOBILE_ROLE_TABS[0];

  const [newMobLabel, setNewMobLabel] = useState('');
  const [newMobIcon, setNewMobIcon] = useState<MobileNavIconName>('compass');
  const [newMobCustomIconUrl, setNewMobCustomIconUrl] = useState('');
  const [newMobAction, setNewMobAction] = useState<MobileNavActionType>('view');
  const [newMobTarget, setNewMobTarget] = useState('plans');

  const [editingMobId, setEditingMobId] = useState<string | null>(null);
  const [editingMobDraft, setEditingMobDraft] = useState<{
    label: string;
    iconName: MobileNavIconName;
    customIconUrl: string;
    actionType: MobileNavActionType;
    target: string;
  } | null>(null);

  const commitMobileNav = (next: MobileNavItem[]) => {
    const nextByRole = {
      ...resolvedMobileNavByRole,
      [activeMobileRole]: next,
    };
    onUpdateSiteConfig({
      ...siteConfig,
      mobileNav: activeMobileRole === 'guest' ? next : siteConfig.mobileNav ?? DEFAULT_MOBILE_NAV,
      mobileNavByRole: nextByRole,
    });
  };

  const handleAddMobileItem = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newMobLabel.trim();
    if (!label) return;
    const item: MobileNavItem = {
      id: `mob-${Date.now()}`,
      label,
      iconName: newMobIcon,
      customIconUrl: newMobCustomIconUrl.trim() || undefined,
      actionType: newMobAction,
      target: newMobTarget.trim() || (newMobAction === 'map' ? 'kk-nearby-map' : 'home'),
      isVisible: true,
    };
    commitMobileNav([...mobileNav, item]);
    setNewMobLabel('');
    setNewMobCustomIconUrl('');
    setNewMobTarget('plans');
  };

  const startEditMobileItem = (item: MobileNavItem) => {
    setEditingMobId(item.id);
    setEditingMobDraft({
      label: item.label,
      iconName: item.iconName,
      customIconUrl: item.customIconUrl ?? '',
      actionType: item.actionType,
      target: item.target,
    });
  };

  const saveEditMobileItem = (id: string) => {
    if (!editingMobDraft || !editingMobDraft.label.trim()) return;
    commitMobileNav(
      mobileNav.map((item) =>
        item.id === id
          ? {
              ...item,
              label: editingMobDraft.label.trim(),
              iconName: editingMobDraft.iconName,
              customIconUrl: editingMobDraft.customIconUrl.trim() || undefined,
              actionType: editingMobDraft.actionType,
              target: editingMobDraft.target.trim() || 'home',
            }
          : item,
      ),
    );
    setEditingMobId(null);
    setEditingMobDraft(null);
  };

  // --- Roadmap State ---
  const roadmap: RoadmapConfig = {
    ...DEFAULT_ROADMAP_CONFIG,
    ...(siteConfig.roadmap ?? {}),
    steps:
      siteConfig.roadmap?.steps && siteConfig.roadmap.steps.length > 0
        ? siteConfig.roadmap.steps
        : DEFAULT_ROADMAP_CONFIG.steps,
  };

  const [newStepNumber, setNewStepNumber] = useState(
    toPersianDigits(String(roadmap.steps.length + 1).padStart(2, '0')),
  );
  const [newStepTitle, setNewStepTitle] = useState('');
  const [newStepDesc, setNewStepDesc] = useState('');
  const [newStepIcon, setNewStepIcon] = useState<RoadmapIconName>('sparkles');
  const [newStepImage, setNewStepImage] = useState('');
  const [stepUploadError, setStepUploadError] = useState('');

  const [editingStepId, setEditingStepId] = useState<string | null>(null);
  const [editingStepDraft, setEditingStepDraft] = useState<{
    stepNumber: string;
    title: string;
    description: string;
    iconName: RoadmapIconName;
    imageUrl: string;
  } | null>(null);

  const handleStepImageUpload = async (
    file: File | undefined,
    onDone: (dataUrl: string) => void,
  ) => {
    if (!file) return;
    setStepUploadError('');
    try {
      const dataUrl = await processCategoryUploadFile(file);
      onDone(dataUrl);
    } catch (err) {
      setStepUploadError(
        err instanceof Error && err.message
          ? err.message
          : 'بارگذاری تصویر ناموفق بود.',
      );
    }
  };

  const commitRoadmap = (next: RoadmapConfig) => {
    onUpdateSiteConfig({
      ...siteConfig,
      roadmap: next,
    });
  };

  const handleAddRoadmapStep = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newStepTitle.trim();
    const description = newStepDesc.trim();
    if (!title || !description) return;
    const step: RoadmapStepRecord = {
      id: `step-${Date.now()}`,
      stepNumber:
        newStepNumber.trim() ||
        toPersianDigits(String(roadmap.steps.length + 1).padStart(2, '0')),
      title,
      description,
      iconName: newStepIcon,
      imageUrl: newStepImage.trim() || undefined,
      enabled: true,
    };
    const nextSteps = [...roadmap.steps, step];
    commitRoadmap({ ...roadmap, steps: nextSteps });
    setNewStepNumber(toPersianDigits(String(nextSteps.length + 1).padStart(2, '0')));
    setNewStepTitle('');
    setNewStepDesc('');
    setNewStepImage('');
  };

  const startEditStep = (step: RoadmapStepRecord) => {
    setEditingStepId(step.id);
    setEditingStepDraft({
      stepNumber: step.stepNumber,
      title: step.title,
      description: step.description,
      iconName: step.iconName,
      imageUrl: step.imageUrl ?? '',
    });
  };

  const saveEditStep = (id: string) => {
    if (!editingStepDraft || !editingStepDraft.title.trim()) return;
    commitRoadmap({
      ...roadmap,
      steps: roadmap.steps.map((s) =>
        s.id === id
          ? {
              ...s,
              stepNumber: editingStepDraft.stepNumber.trim() || s.stepNumber,
              title: editingStepDraft.title.trim(),
              description: editingStepDraft.description.trim() || s.description,
              iconName: editingStepDraft.iconName,
              imageUrl: editingStepDraft.imageUrl.trim() || undefined,
            }
          : s,
      ),
    });
    setEditingStepId(null);
    setEditingStepDraft(null);
  };

  return (
    <div className="space-y-8 pt-4 border-t border-slate-200 dark:border-slate-800">
      {/* Section A: Mobile Bottom Tab Bar Editor */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl border border-teal-700/25 dark:border-teal-400/30 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </span>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                نوار چسبان پایین موبایل (به تفکیک نقش کاربر)
              </h2>
              <p className="text-xs leading-6 text-slate-600 dark:text-slate-400">
                دکمه‌های پایین صفحه گوشی را برای هر نقش به‌صورت مستقل اضافه، ویرایش، جابه‌جا یا مخفی کنید. حداکثر ۵ گزینه فعال اول نمایش داده می‌شود (برای{' '}
                <strong className="text-slate-900 dark:text-slate-100">
                  {activeRoleMeta.label}
                </strong>{' '}
                الان{' '}
                <strong className="text-slate-900 dark:text-slate-100">
                  {toPersianDigits(visibleMobileCount)}
                </strong>{' '}
                گزینه فعال است).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              commitMobileNav(
                DEFAULT_MOBILE_NAV_BY_ROLE[activeMobileRole].map((item) => ({
                  ...item,
                })),
              )
            }
            className="kk-box-sub inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-700/60 dark:hover:border-teal-400/60 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>بازگردانی پیش‌فرض «{activeRoleMeta.label}»</span>
          </button>
        </div>

        {/* Role Switcher Tabs */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {MOBILE_ROLE_TABS.map((rt) => {
              const active = activeMobileRole === rt.key;
              return (
                <button
                  key={rt.key}
                  type="button"
                  onClick={() => {
                    setActiveMobileRole(rt.key);
                    setEditingMobId(null);
                    setEditingMobDraft(null);
                  }}
                  className={`rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap cursor-pointer border transition-colors ${
                    active
                      ? 'bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 border-teal-700 dark:border-teal-400'
                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-600'
                  }`}
                >
                  {rt.label}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {activeRoleMeta.hint}
          </p>
        </div>

        {/* Add Mobile Nav Item Form */}
        <form
          onSubmit={handleAddMobileItem}
          className="kk-surface rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              عنوان دکمه
            </label>
            <input
              type="text"
              value={newMobLabel}
              onChange={(e) => setNewMobLabel(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              آیکون
            </label>
            <SmartSelect
              searchable
              value={newMobIcon}
              title="انتخاب آیکون دکمه"
              onChange={(val) => setNewMobIcon(val as MobileNavIconName)}
              options={MOBILE_ICON_OPTIONS}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              نوع عملکرد
            </label>
            <SmartSelect
              searchable
              value={newMobAction}
              title="نوع عملکرد دکمه"
              onChange={(val) => setNewMobAction(val as MobileNavActionType)}
              options={MOBILE_ACTION_OPTIONS}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              مقصد / شناسه صفحه
            </label>
            <input
              type="text"
              dir="ltr"
              value={newMobTarget}
              onChange={(e) => setNewMobTarget(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num text-slate-900 dark:text-slate-100"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 py-2.5 px-4 text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>افزودن دکمه</span>
          </button>

          <div className="sm:col-span-2 lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200/80 dark:border-slate-800">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                آیکون سفارشی یا فاوآیکون (اختیاری)
              </label>
              <input
                type="text"
                dir="ltr"
                value={newMobCustomIconUrl}
                onChange={(e) => setNewMobCustomIconUrl(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-mono-num text-slate-900 dark:text-slate-100"
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                مثال: <span dir="ltr">/icon.svg</span> یا آدرس کامل فایل SVG/PNG؛ اگر خالی باشد آیکون پیش‌فرض بالا نمایش داده می‌شود.
              </p>
            </div>
            <div className="kk-box-sub rounded-xl px-3.5 py-2.5 text-[11px] leading-5 text-slate-600 dark:text-slate-300 flex items-center">
              <span>
                نکته: اگر تعداد دکمه‌های فعال <strong>فرد</strong> باشد (مثل ۳ یا ۵)، دکمه وسط به‌صورت خودکار بزرگ‌تر و برجسته‌تر نمایش داده می‌شود.
              </span>
            </div>
          </div>
        </form>

        {/* Mobile Nav Items List */}
        <div className="space-y-2.5">
          {mobileNav.map((item, idx) => {
            const isEditing = editingMobId === item.id && editingMobDraft !== null;
            return (
              <div
                key={item.id}
                className={`kk-surface rounded-2xl p-4 space-y-3 ${
                  item.isVisible ? '' : 'opacity-70'
                }`}
              >
                {isEditing ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        عنوان
                      </label>
                      <input
                        type="text"
                        value={editingMobDraft.label}
                        onChange={(e) =>
                          setEditingMobDraft({
                            ...editingMobDraft,
                            label: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        آیکون
                      </label>
                      <SmartSelect
                        compact
                        searchable
                        value={editingMobDraft.iconName}
                        title="ویرایش آیکون دکمه"
                        onChange={(val) =>
                          setEditingMobDraft({
                            ...editingMobDraft,
                            iconName: val as MobileNavIconName,
                          })
                        }
                        options={MOBILE_ICON_OPTIONS}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        عملکرد
                      </label>
                      <SmartSelect
                        compact
                        searchable
                        value={editingMobDraft.actionType}
                        title="ویرایش عملکرد دکمه"
                        onChange={(val) =>
                          setEditingMobDraft({
                            ...editingMobDraft,
                            actionType: val as MobileNavActionType,
                          })
                        }
                        options={MOBILE_ACTION_OPTIONS}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        مقصد
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={editingMobDraft.target}
                        onChange={(e) =>
                          setEditingMobDraft({
                            ...editingMobDraft,
                            target: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono-num text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        آدرس آیکون سفارشی (اختیاری)
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={editingMobDraft.customIconUrl}
                        onChange={(e) =>
                          setEditingMobDraft({
                            ...editingMobDraft,
                            customIconUrl: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono-num text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => saveEditMobileItem(item.id)}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 text-white dark:text-slate-950 py-1.5 px-3 text-xs font-bold cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>ذخیره</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMobId(null);
                          setEditingMobDraft(null);
                        }}
                        aria-label="انصراف"
                        className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-700 dark:text-slate-200 shrink-0">
                        {toPersianDigits(idx + 1)}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-100 break-words">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-400">
                          آیکون:{' '}
                          {MOBILE_ICON_OPTIONS.find((o) => o.value === item.iconName)
                            ?.label ?? item.iconName}{' '}
                          ·{' '}
                          {MOBILE_ACTION_OPTIONS.find(
                            (o) => o.value === item.actionType,
                          )?.label ?? item.actionType}{' '}
                          (<span dir="ltr">{item.target}</span>)
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => commitMobileNav(moveItem(mobileNav, idx, -1))}
                        aria-label="جابجایی به بالا"
                        className="p-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed transition-colors"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === mobileNav.length - 1}
                        onClick={() => commitMobileNav(moveItem(mobileNav, idx, 1))}
                        aria-label="جابجایی به پایین"
                        className="p-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed transition-colors"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditMobileItem(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold text-teal-800 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/40 cursor-pointer transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>ویرایش</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          commitMobileNav(
                            mobileNav.map((m) =>
                              m.id === item.id ? { ...m, isVisible: !m.isVisible } : m,
                            ),
                          )
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors ${
                          item.isVisible
                            ? 'text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                            : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {item.isVisible ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                        <span>{item.isVisible ? 'فعال' : 'مخفی'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          commitMobileNav(mobileNav.filter((m) => m.id !== item.id))
                        }
                        aria-label="حذف دکمه موبایل"
                        className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Section B: 4-Step Vertical Curved Roadmap Editor */}
      <section className="space-y-4 pt-6 border-t border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl border border-teal-700/25 dark:border-teal-400/30 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
              <Route className="w-5 h-5" />
            </span>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                نقشه مسیر ۴ قدم صفحه اصلی (Roadmap)
              </h2>
              <p className="text-xs leading-6 text-slate-600 dark:text-slate-400">
                مراحل عمودی و منحنی صفحه اصلی، آیکون هر قدم و متن نتیجه نهایی را به‌صورت زنده ویرایش کنید.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              commitRoadmap({
                ...DEFAULT_ROADMAP_CONFIG,
                steps: DEFAULT_ROADMAP_CONFIG.steps.map((s) => ({ ...s })),
              })
            }
            className="kk-box-sub inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-700/60 dark:hover:border-teal-400/60 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>بازگردانی پیش‌فرض</span>
          </button>
        </div>

        {/* Roadmap Header & Outcome Card Settings */}
        <div className="kk-surface rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              برچسب بالای مسیر (Eyebrow)
            </label>
            <input
              type="text"
              value={roadmap.eyebrow}
              onChange={(e) =>
                commitRoadmap({ ...roadmap, eyebrow: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              نشان پایانی (Outcome Badge)
            </label>
            <input
              type="text"
              value={roadmap.outcomeBadge}
              onChange={(e) =>
                commitRoadmap({ ...roadmap, outcomeBadge: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              تیتر کارت نتیجه نهایی
            </label>
            <input
              type="text"
              value={roadmap.outcomeTitle}
              onChange={(e) =>
                commitRoadmap({ ...roadmap, outcomeTitle: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              توضیح کارت نتیجه نهایی
            </label>
            <input
              type="text"
              value={roadmap.outcomeSubtitle}
              onChange={(e) =>
                commitRoadmap({ ...roadmap, outcomeSubtitle: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              متن دکمه نهایی (CTA)
            </label>
            <input
              type="text"
              value={
                roadmap.outcomeCtaLabel ??
                DEFAULT_ROADMAP_CONFIG.outcomeCtaLabel ??
                ''
              }
              onChange={(e) =>
                commitRoadmap({ ...roadmap, outcomeCtaLabel: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              مقصد دکمه نهایی
            </label>
            <SmartSelect
              value={
                roadmap.outcomeCtaTarget ??
                DEFAULT_ROADMAP_CONFIG.outcomeCtaTarget ??
                'businesses'
              }
              title="مقصد دکمه نهایی نقشه مسیر"
              onChange={(val) =>
                commitRoadmap({ ...roadmap, outcomeCtaTarget: val })
              }
              options={[
                { value: 'businesses', label: 'فهرست کسب‌وکارها و رزرو' },
                { value: 'register-business', label: 'ثبت کسب‌وکار جدید' },
                { value: 'plans', label: 'پلن‌ها و تعرفه‌ها' },
                { value: 'contact', label: 'تماس با ما' },
                { value: 'about', label: 'درباره ما' },
              ]}
            />
          </div>
        </div>

        {/* Add Roadmap Step Form */}
        <form
          onSubmit={handleAddRoadmapStep}
          className="kk-surface rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
        >
          <div className="space-y-1 lg:col-span-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              شماره
            </label>
            <input
              type="text"
              value={newStepNumber}
              onChange={(e) => setNewStepNumber(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-sm text-center text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1 lg:col-span-3">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              عنوان مرحله
            </label>
            <input
              type="text"
              value={newStepTitle}
              onChange={(e) => setNewStepTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1 lg:col-span-4">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              توضیح کوتاه
            </label>
            <input
              type="text"
              value={newStepDesc}
              onChange={(e) => setNewStepDesc(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1 lg:col-span-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              آیکون
            </label>
            <SmartSelect
              searchable
              value={newStepIcon}
              title="انتخاب آیکون مرحله"
              onChange={(val) => setNewStepIcon(val as RoadmapIconName)}
              options={ROADMAP_ICON_OPTIONS}
            />
          </div>
          <button
            type="submit"
            className="lg:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 py-2.5 px-3 text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>افزودن مرحله</span>
          </button>

          <div className="sm:col-span-2 lg:col-span-12 pt-2 border-t border-slate-200/80 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <div className="sm:col-span-6 space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                تصویر یا گرافیک مرحله
              </label>
              <SmartSelect
                searchable
                value={
                  VISUAL_MEDIA_LIBRARY.some((a) => a.value === newStepImage)
                    ? newStepImage
                    : newStepImage
                      ? '__custom__'
                      : '__auto__'
                }
                title="انتخاب تصویر مرحله"
                onChange={(val) => setNewStepImage(val === '__auto__' || val === '__custom__' ? '' : val)}
                options={STEP_IMAGE_OPTIONS}
              />
            </div>
            <div className="sm:col-span-4 space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                آپلود تصویر اختصاصی
              </label>
              <label className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>بارگذاری تصویر</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    void handleStepImageUpload(e.target.files?.[0], (url) => setNewStepImage(url));
                    e.currentTarget.value = '';
                  }}
                />
              </label>
            </div>
            <div className="sm:col-span-2 flex items-center justify-center">
              <div className="w-16 h-12 rounded-lg overflow-hidden bg-[#EBEFF6] dark:bg-slate-800 ring-1 ring-slate-900/10 dark:ring-white/10">
                <SafeImage
                  src={
                    resolveRoadmapStepImage({
                      imageUrl: newStepImage,
                      title: newStepTitle,
                      description: newStepDesc,
                      iconName: newStepIcon,
                    }).src
                  }
                  alt="پیش‌نمایش تصویر مرحله جدید"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
          {stepUploadError && (
            <p className="sm:col-span-2 lg:col-span-12 text-xs font-semibold text-rose-600 dark:text-rose-400">
              {stepUploadError}
            </p>
          )}
        </form>

        {/* Roadmap Steps List */}
        <div className="space-y-2.5">
          {roadmap.steps.map((step, idx) => {
            const isEditing =
              editingStepId === step.id && editingStepDraft !== null;
            return (
              <div
                key={step.id}
                className={`kk-surface rounded-2xl p-4 space-y-3 ${
                  step.enabled ? '' : 'opacity-70'
                }`}
              >
                {isEditing ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end">
                    <div className="space-y-1 lg:col-span-1">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        شماره
                      </label>
                      <input
                        type="text"
                        value={editingStepDraft.stepNumber}
                        onChange={(e) =>
                          setEditingStepDraft({
                            ...editingStepDraft,
                            stepNumber: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-xs text-center text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="space-y-1 lg:col-span-3">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        عنوان
                      </label>
                      <input
                        type="text"
                        value={editingStepDraft.title}
                        onChange={(e) =>
                          setEditingStepDraft({
                            ...editingStepDraft,
                            title: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="space-y-1 lg:col-span-4">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        توضیح
                      </label>
                      <input
                        type="text"
                        value={editingStepDraft.description}
                        onChange={(e) =>
                          setEditingStepDraft({
                            ...editingStepDraft,
                            description: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="space-y-1 lg:col-span-2">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        آیکون
                      </label>
                      <SmartSelect
                        compact
                        searchable
                        value={editingStepDraft.iconName}
                        title="ویرایش آیکون مرحله"
                        onChange={(val) =>
                          setEditingStepDraft({
                            ...editingStepDraft,
                            iconName: val as RoadmapIconName,
                          })
                        }
                        options={ROADMAP_ICON_OPTIONS}
                      />
                    </div>
                    <div className="lg:col-span-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => saveEditStep(step.id)}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 text-white dark:text-slate-950 py-1.5 px-2.5 text-xs font-bold cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>ذخیره</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStepId(null);
                          setEditingStepDraft(null);
                        }}
                        aria-label="انصراف"
                        className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="sm:col-span-2 lg:col-span-12 pt-2 border-t border-slate-200/80 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                      <div className="sm:col-span-6 space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          تصویر مرحله
                        </label>
                        <SmartSelect
                          compact
                          searchable
                          value={
                            VISUAL_MEDIA_LIBRARY.some((a) => a.value === editingStepDraft.imageUrl)
                              ? editingStepDraft.imageUrl
                              : editingStepDraft.imageUrl
                                ? '__auto__'
                                : '__auto__'
                          }
                          title="ویرایش تصویر مرحله"
                          onChange={(val) =>
                            setEditingStepDraft({
                              ...editingStepDraft,
                              imageUrl: val === '__auto__' ? '' : val,
                            })
                          }
                          options={STEP_IMAGE_OPTIONS}
                        />
                      </div>
                      <div className="sm:col-span-4 space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          آپلود تصویر جایگزین
                        </label>
                        <label className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>انتخاب فایل</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              void handleStepImageUpload(e.target.files?.[0], (url) =>
                                setEditingStepDraft({ ...editingStepDraft, imageUrl: url }),
                              );
                              e.currentTarget.value = '';
                            }}
                          />
                        </label>
                      </div>
                      <div className="sm:col-span-2 flex items-center justify-center">
                        <div className="w-16 h-12 rounded-lg overflow-hidden bg-[#EBEFF6] dark:bg-slate-800 ring-1 ring-slate-900/10 dark:ring-white/10">
                          <SafeImage
                            src={
                              resolveRoadmapStepImage({
                                imageUrl: editingStepDraft.imageUrl,
                                title: editingStepDraft.title,
                                description: editingStepDraft.description,
                                iconName: editingStepDraft.iconName,
                              }).src
                            }
                            alt="پیش‌نمایش تصویر مرحله"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-14 h-11 rounded-lg overflow-hidden bg-[#EBEFF6] dark:bg-slate-800 ring-1 ring-slate-900/10 dark:ring-white/10 shrink-0">
                        <SafeImage
                          src={resolveRoadmapStepImage(step).src}
                          alt={step.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="px-2 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-xs font-black text-teal-700 dark:text-teal-300 shrink-0">
                        {toPersianDigits(step.stepNumber)}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {step.title}
                        </div>
                        <div className="text-xs leading-6 text-slate-600 dark:text-slate-400">
                          {step.description}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() =>
                          commitRoadmap({
                            ...roadmap,
                            steps: moveItem(roadmap.steps, idx, -1),
                          })
                        }
                        aria-label="جابجایی مرحله به بالا"
                        className="p-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed transition-colors"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === roadmap.steps.length - 1}
                        onClick={() =>
                          commitRoadmap({
                            ...roadmap,
                            steps: moveItem(roadmap.steps, idx, 1),
                          })
                        }
                        aria-label="جابجایی مرحله به پایین"
                        className="p-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed transition-colors"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditStep(step)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold text-teal-800 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/40 cursor-pointer transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>ویرایش</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          commitRoadmap({
                            ...roadmap,
                            steps: roadmap.steps.map((s) =>
                              s.id === step.id ? { ...s, enabled: !s.enabled } : s,
                            ),
                          })
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors ${
                          step.enabled
                            ? 'text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                            : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {step.enabled ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                        <span>{step.enabled ? 'فعال' : 'مخفی'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          commitRoadmap({
                            ...roadmap,
                            steps: roadmap.steps.filter((s) => s.id !== step.id),
                          })
                        }
                        aria-label="حذف مرحله"
                        className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
