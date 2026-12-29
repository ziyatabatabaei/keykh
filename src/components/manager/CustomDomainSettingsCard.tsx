import { memo, useState } from 'react';
import { CheckCircle2, Clock, Globe, Lock, ShieldCheck } from 'lucide-react';
import { validateCustomDomainHostname } from '@/src/lib/routing';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';

type CustomDomainStatus = 'unconfigured' | 'pending_dns' | 'active';

interface CustomDomainSettingsCardProps {
  tenantSlug: string;
  customDomain?: string;
  customDomainStatus?: CustomDomainStatus;
  canCustomBrand: boolean;
  onChange: (domain: string | undefined, status: CustomDomainStatus) => void;
}

export const CustomDomainSettingsCard = memo(function CustomDomainSettingsCard({
  tenantSlug,
  customDomain = '',
  customDomainStatus = 'unconfigured',
  canCustomBrand,
  onChange,
}: CustomDomainSettingsCardProps) {
  const [draft, setDraft] = useState(customDomain);
  const validation = validateCustomDomainHostname(draft);
  const normalizedDraft = validation.valid ? validation.normalized : '';
  const activeStatus: CustomDomainStatus = normalizedDraft
    ? customDomainStatus === 'active' && normalizedDraft === customDomain.trim().toLowerCase()
      ? 'active'
      : 'pending_dns'
    : 'unconfigured';

  const handleDraftChange = (val: string) => {
    setDraft(val);
    const check = validateCustomDomainHostname(val);
    if (check.valid) {
      const nextNorm = check.normalized || '';
      if (!nextNorm) {
        onChange(undefined, 'unconfigured');
      } else if (
        customDomainStatus === 'active' &&
        nextNorm === customDomain.trim().toLowerCase()
      ) {
        onChange(nextNorm, 'active');
      } else {
        // Managers cannot self-approve DNS/SSL; any new or changed hostname waits for admin/server verification.
        onChange(nextNorm, 'pending_dns');
      }
    }
  };

  return (
    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-slate-100">
          <Globe className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
          <span>اتصال دامنه اختصاصی (سایت مستقل کسب‌وکار)</span>
          <FieldInfoPopover
            title="دامنه اختصاصی"
            description="علاوه بر زیردامنه رایگان، می‌توانید دامنه مستقل خود (مثلاً nobat.brand.ir) را ثبت کنید تا پس از تنظیم رکورد CNAME و تایید مدیر پلتفرم/سرور فعال شود."
          />
        </div>
        {!canCustomBrand && (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-300">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>نیازمند قابلیت برندینگ اختصاصی</span>
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label
            htmlFor="kk-custom-domain-input"
            className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200"
          >
            نشانی دامنه مستقل (بدون http/https)
          </label>
          <input
            id="kk-custom-domain-input"
            type="text"
            dir="ltr"
            disabled={!canCustomBrand}
            maxLength={180}
            value={draft}
            onChange={(e) => handleDraftChange(e.target.value)}
            className={`w-full min-h-[40px] rounded-xl border px-3 py-2 text-xs font-mono-num bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 disabled:opacity-50 ${
              !validation.valid
                ? 'border-rose-500 dark:border-rose-400'
                : 'border-slate-300 dark:border-slate-700 focus:border-teal-700 dark:focus:border-blue-400'
            }`}
          />
          {!validation.valid && validation.error ? (
            <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-400">
              {validation.error}
            </p>
          ) : (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              مثال: <span className="font-mono-num" dir="ltr">nobat.mybrand.ir</span> (آدرس پیش‌فرض:{' '}
              <span className="font-mono-num" dir="ltr">{tenantSlug}.keykhalie.ir</span>)
            </p>
          )}
        </div>

        <div className="space-y-1">
          <div className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            وضعیت اتصال DNS و گواهی SSL
          </div>
          <div
            className={`min-h-[40px] rounded-xl border px-3 py-2 text-xs flex items-center gap-2 font-bold ${
              activeStatus === 'active'
                ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-300'
                : activeStatus === 'pending_dns'
                  ? 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400'
            }`}
          >
            {activeStatus === 'active' ? (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>تاییدشده و فعال (SSL صادر شده)</span>
              </>
            ) : activeStatus === 'pending_dns' ? (
              <>
                <Clock className="w-4 h-4 shrink-0" />
                <span>در انتظار تنظیم CNAME و تایید ادمین</span>
              </>
            ) : (
              <>
                <Globe className="w-4 h-4 shrink-0" />
                <span>تنظیم‌نشده</span>
              </>
            )}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-5">
            فعال‌سازی نهایی دامنه پس از بررسی DNS و SSL توسط ادمین کل انجام می‌شود.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-3 space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300 leading-5">
        <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
          <ShieldCheck className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
          <span>راهنمای رکورد DNS برای اتصال نهایی روی سرور:</span>
        </div>
        <div className="font-mono-num text-[11px] text-slate-800 dark:text-slate-200" dir="ltr">
          Type: CNAME · Host: @ یا nobat · Target: keykhalie.ir
        </div>
        <p>
          تغییرات اینجا بلافاصله در تنظیمات پروفایل ذخیره می‌شود، اما فعال‌سازی واقعی دامنه در اینترنت نیازمند ثبت رکورد DNS و صدور گواهی SSL روی وب‌سرور (Nginx / Caddy) در استقرار نهایی است.
        </p>
      </div>
    </div>
  );
});
