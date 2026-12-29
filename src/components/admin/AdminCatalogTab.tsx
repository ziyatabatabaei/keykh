import { memo, useState } from 'react';
import { Plus } from 'lucide-react';
import { FeatureCatalogItem } from '@/src/types/contracts';
import { ConfirmDialogState } from '@/src/components/ui/ConfirmDialog';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';

interface AdminCatalogTabProps {
  featureCatalog: FeatureCatalogItem[];
  onAddFeatureCatalogItem: (item: FeatureCatalogItem) => void;
  onToggleGlobalFeature: (featureKey: string) => void;
  setConfirmDialog: (dialog: ConfirmDialogState | null) => void;
}

const GROUP_LABELS: Record<FeatureCatalogItem['group'], string> = {
  profile: 'پروفایل',
  booking: 'رزرو و پرداخت',
  operations: 'عملیات و پذیرش',
  growth: 'رشد و بازاریابی',
  loyalty: 'وفاداری و کیف پول',
  branches: 'چندشعبه‌ای و تیم',
  branding: 'برندسازی',
};

export const AdminCatalogTab = memo(function AdminCatalogTab({
  featureCatalog,
  onAddFeatureCatalogItem,
  onToggleGlobalFeature,
  setConfirmDialog,
}: AdminCatalogTabProps) {
  const [featKey, setFeatKey] = useState('');
  const [featName, setFeatName] = useState('');
  const [featDesc, setFeatDesc] = useState('');
  const [featGroup, setFeatGroup] = useState<FeatureCatalogItem['group']>('growth');

  const handleAddFeatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedKey = featKey.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    if (!cleanedKey || !featName.trim()) return;
    onAddFeatureCatalogItem({
      key: cleanedKey,
      name: featName.trim(),
      description: featDesc.trim() || 'قابلیت اضافه‌شده به کاتالوگ مرکزی پلتفرم',
      group: featGroup,
      globallyEnabled: true,
    });
    setFeatKey('');
    setFeatName('');
    setFeatDesc('');
  };

  return (
    <div key="admin-catalog" className="space-y-6 kk-tab-panel-enter">
      <div className="flex items-center gap-2">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
          کاتالوگ مرکزی امکانات (Feature Catalog)
        </h1>
        <FieldInfoPopover
          title="کاتالوگ امکانات"
          description="هر قابلیت جدیدی که اینجا اضافه کنید، بدون نیاز به تغییر کد، به‌صورت خودکار وارد ماتریس پلن‌ها می‌شود."
        />
      </div>

      <form
        onSubmit={handleAddFeatSubmit}
        className="kk-surface rounded-2xl p-6 space-y-4"
      >
        <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
          ثبت قابلیت جدید در سیستم
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              کلید سیستمی قابلیت (انگلیسی)
            </label>
            <input
              type="text"
              dir="ltr"
              value={featKey}
              onChange={(e) => setFeatKey(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-slate-100"
            />
            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
              فقط حروف انگلیسی کوچک و زیرخط (مثل vip_club)
            </span>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              عنوان فارسی قابلیت
            </label>
            <input
              type="text"
              value={featName}
              onChange={(e) => setFeatName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
              در کارت تعرفه‌ها و پنل مدیران نمایش داده می‌شود
            </span>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              گروه دسته‌بندی قابلیت
            </label>
            <SmartSelect
              value={featGroup}
              title="گروه دسته‌بندی قابلیت"
              onChange={(val) =>
                setFeatGroup(val as FeatureCatalogItem['group'])
              }
              options={[
                { value: 'profile', label: 'پروفایل' },
                { value: 'booking', label: 'رزرو و پرداخت' },
                { value: 'operations', label: 'عملیات و پذیرش' },
                { value: 'growth', label: 'رشد و بازاریابی' },
                { value: 'loyalty', label: 'وفاداری و کیف پول' },
                { value: 'branches', label: 'چندشعبه‌ای و تیم' },
                { value: 'branding', label: 'برندسازی' },
              ]}
            />
          </div>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            توضیح کاربرد قابلیت برای مدیران
          </label>
          <input
            type="text"
            value={featDesc}
            onChange={(e) => setFeatDesc(e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>افزودن به کاتالوگ</span>
        </button>
      </form>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
        {featureCatalog.map((feat) => (
          <div
            key={feat.key}
            className="p-5 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {feat.name}
                </span>
                <span className="text-[11px] font-semibold text-teal-700 dark:text-blue-400">
                  {GROUP_LABELS[feat.group] ?? feat.group}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                  {feat.key}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {feat.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setConfirmDialog({
                  title: feat.globallyEnabled ? 'غیرفعال‌سازی سراسری قابلیت' : 'فعال‌سازی سراسری قابلیت',
                  message: feat.globallyEnabled
                    ? `قابلیت «${feat.name}» برای تمام کسب‌وکارها خاموش می‌شود. ادامه می‌دهید؟`
                    : `قابلیت «${feat.name}» در کل سیستم فعال می‌شود. ادامه می‌دهید؟`,
                  confirmLabel: feat.globallyEnabled ? 'خاموش کردن' : 'فعال‌سازی',
                  tone: feat.globallyEnabled ? 'danger' : 'default',
                  onConfirm: () => onToggleGlobalFeature(feat.key),
                })
              }
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                feat.globallyEnabled
                  ? 'border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 bg-emerald-50/60 dark:bg-emerald-950/25'
                  : 'border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 bg-rose-50/60 dark:bg-rose-950/25'
              }`}
            >
              {feat.globallyEnabled ? 'فعال در کل سیستم' : 'خاموش سراسری'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
});
