import { useState } from 'react';
import { Check, Phone, Trash2 } from 'lucide-react';
import { Tenant } from '@/src/types/contracts';
import { FieldInfoPopover } from '@/src/components/FieldInfoPopover';
import { SmartSelect } from '@/src/components/SmartSelectField';
import { ConfirmDialogState } from '@/src/components/ConfirmDialog';

interface ManagerContactTabProps {
  currentDraft: Tenant;
  setProfileDraft: (tenant: Tenant) => void;
  onUpdateTenantProfile: (tenant: Tenant) => void;
  setConfirmDialog: (dialog: ConfirmDialogState | null) => void;
}

export function ManagerContactTab({
  currentDraft,
  setProfileDraft,
  onUpdateTenantProfile,
  setConfirmDialog,
}: ManagerContactTabProps) {
  const [newChannelPlatform, setNewChannelPlatform] = useState<
    'eitaa' | 'rubika' | 'whatsapp' | 'telegram' | 'instagram' | 'custom'
  >('eitaa');
  const [newChannelLabel, setNewChannelLabel] = useState('');
  const [newChannelUrl, setNewChannelUrl] = useState('');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setConfirmDialog({
          title: 'ذخیره راه‌های ارتباطی کسب‌وکار',
          message:
            'شماره تماس، اینستاگرام و کانال‌های پیام‌رسان در سربرگ صفحه و دکمه شناور ارتباط با کسب‌وکار نمایش داده می‌شوند. تایید می‌کنید؟',
          confirmLabel: 'ذخیره راه‌های ارتباطی',
          onConfirm: () => onUpdateTenantProfile(currentDraft),
        });
      }}
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6"
    >
      <div className="space-y-1">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
          مدیریت راه‌های ارتباطی کسب‌وکار
        </h1>
        <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">
          تمامی شماره‌ها و شبکه‌های اجتماعی ثبت‌شده در این بخش، فقط برای همین کسب‌وکار در سربرگ پروفایل و دکمه شناور پایین صفحه نمایش داده می‌شوند.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
            شماره تماس مستقیم
          </label>
          <input
            type="text"
            value={currentDraft.phone}
            dir="ltr"
            onChange={(e) => setProfileDraft({ ...currentDraft, phone: e.target.value })}
            placeholder="021-88991122"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
          />
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            برای دکمه تماس سریع در صفحه کسب‌وکار و منوی شناور استفاده می‌شود.
          </span>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
            آیدی یا لینک اینستاگرام
          </label>
          <input
            type="text"
            value={currentDraft.instagram ?? ''}
            dir="ltr"
            onChange={(e) =>
              setProfileDraft({ ...currentDraft, instagram: e.target.value })
            }
            placeholder="@salon.ziba"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
          />
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            فقط نام کاربری یا لینک کامل صفحه اینستاگرام مجموعه را وارد کنید.
          </span>
        </div>
      </div>

      {/* Custom Communication Channels (Eitaa, Rubika, WhatsApp, etc.) */}
      <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center gap-2 min-w-0">
          <Phone className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
            پیام‌رسان‌ها و کانال‌های ارتباطی دلخواه
          </span>
          <FieldInfoPopover
            title="پیام‌رسان‌ها و لینک‌های ارتباطی"
            description="ایتا، روبیکا، واتس‌اپ، تلگرام یا هر لینک ارتباطی دیگر را اضافه کنید تا مشتری مستقیماً با مجموعه شما در ارتباط باشد."
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <SmartSelect
            searchable
            value={newChannelPlatform}
            title="انتخاب پیام‌رسان یا کانال"
            onChange={(val) => {
              const plat = val as typeof newChannelPlatform;
              setNewChannelPlatform(plat);
              if (!newChannelLabel) {
                const labels: Record<string, string> = {
                  eitaa: 'ایتا',
                  rubika: 'روبیکا',
                  whatsapp: 'واتس‌اپ',
                  telegram: 'تلگرام',
                  instagram: 'اینستاگرام',
                  custom: 'کانال ارتباطی',
                };
                setNewChannelLabel(labels[plat] || '');
              }
            }}
            options={[
              { value: 'eitaa', label: 'ایتا' },
              { value: 'rubika', label: 'روبیکا' },
              { value: 'whatsapp', label: 'واتس‌اپ' },
              { value: 'telegram', label: 'تلگرام' },
              { value: 'instagram', label: 'اینستاگرام' },
              { value: 'custom', label: 'سایر / سفارشی' },
            ]}
          />
          <input
            type="text"
            value={newChannelLabel}
            onChange={(e) => setNewChannelLabel(e.target.value)}
            placeholder="عنوان (مثلاً پشتیبانی ایتا)"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={newChannelUrl}
              onChange={(e) => setNewChannelUrl(e.target.value)}
              placeholder="لینک (https://...)"
              dir="ltr"
              className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={() => {
                if (!newChannelLabel.trim() || !newChannelUrl.trim()) return;
                const existing = currentDraft.customChannels ?? [];
                const next = [
                  ...existing,
                  {
                    id: `ch-${Date.now()}`,
                    platform: newChannelPlatform,
                    label: newChannelLabel.trim(),
                    url: newChannelUrl.trim(),
                  },
                ];
                setProfileDraft({ ...currentDraft, customChannels: next });
                setNewChannelLabel('');
                setNewChannelUrl('');
              }}
              className="rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-3.5 py-2 text-xs font-bold cursor-pointer shrink-0 transition-colors"
            >
              افزودن
            </button>
          </div>
        </div>

        {Array.isArray(currentDraft.customChannels) && currentDraft.customChannels.length > 0 ? (
          <div className="divide-y divide-slate-200 dark:divide-slate-800 pt-2">
            {currentDraft.customChannels.map((ch) => (
              <div
                key={ch.id}
                className="flex items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div className="min-w-0 truncate">
                  <span className="font-bold text-slate-900 dark:text-slate-100">{ch.label}</span>
                  <span className="text-slate-500 dark:text-slate-400 mx-2">·</span>
                  <span className="font-mono-num text-teal-700 dark:text-blue-300" dir="ltr">
                    {ch.url}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = (currentDraft.customChannels ?? []).filter(
                      (c) => c.id !== ch.id,
                    );
                    setProfileDraft({ ...currentDraft, customChannels: next });
                  }}
                  className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-700 dark:text-rose-400 p-1 cursor-pointer shrink-0 font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف</span>
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
            هنوز پیام‌رسان یا کانال ارتباطی اضافه‌ای ثبت نشده است.
          </p>
        )}
      </div>

      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          پس از افزودن یا حذف هر مورد، برای اعمال روی صفحه عمومی دکمه ذخیره را بزنید.
        </span>
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-5 py-2.5 text-xs font-bold cursor-pointer shrink-0 transition-colors"
        >
          <Check className="w-4 h-4" />
          <span>ذخیره راه‌های ارتباطی</span>
        </button>
      </div>
    </form>
  );
}
