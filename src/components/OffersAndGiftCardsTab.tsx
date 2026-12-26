import { useState } from 'react';
import {
  Check,
  Copy,
  Gift,
  Layers,
  Plus,
  Tag,
  Trash2,
} from 'lucide-react';
import { FieldInfoPopover } from '@/src/components/FieldInfoPopover';
import {
  DiscountCode,
  GiftCard,
  ServiceItem,
  ServicePackage,
  Tenant,
} from '@/src/types/contracts';
import {
  computePackageSavings,
  generateGiftCardCode,
  normalizePromoCode,
} from '@/src/lib/marketingAndOffers';
import {
  formatJalaliDate,
  formatPersianPrice,
  toPersianDigits,
} from '@/src/lib/booking';

interface OffersAndGiftCardsTabProps {
  tenant: Tenant;
  services: ServiceItem[];
  discountCodes?: DiscountCode[];
  servicePackages?: ServicePackage[];
  giftCards?: GiftCard[];
  onSaveDiscountCode?: (item: DiscountCode) => void;
  onDeleteDiscountCode?: (id: string) => void;
  onSaveServicePackage?: (item: ServicePackage) => void;
  onDeleteServicePackage?: (id: string) => void;
  onSaveGiftCard?: (item: GiftCard) => void;
  onDeleteGiftCard?: (id: string) => void;
  activeSubTab?: OffersSubTab;
  onSubTabChange?: (next: OffersSubTab) => void;
}

export type OffersSubTab = 'codes' | 'packages' | 'gifts';

export function OffersAndGiftCardsTab({
  tenant,
  services,
  discountCodes = [],
  servicePackages = [],
  giftCards = [],
  onSaveDiscountCode,
  onDeleteDiscountCode,
  onSaveServicePackage,
  onDeleteServicePackage,
  onSaveGiftCard,
  onDeleteGiftCard,
  activeSubTab,
  onSubTabChange,
}: OffersAndGiftCardsTabProps) {
  const [internalSubTab, setInternalSubTab] = useState<OffersSubTab>('codes');
  const subTab = activeSubTab ?? internalSubTab;
  const setSubTab = (next: OffersSubTab) => {
    setInternalSubTab(next);
    onSubTabChange?.(next);
  };
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Discount code form state
  const [codeText, setCodeText] = useState('');
  const [codeType, setCodeType] = useState<'percent' | 'fixed'>('percent');
  const [codeValue, setCodeValue] = useState('15');
  const [codeMinOrder, setCodeMinOrder] = useState('');
  const [codeMaxUses, setCodeMaxUses] = useState('50');
  const [codeExpires, setCodeExpires] = useState('');
  const [codeDesc, setCodeDesc] = useState('');

  // Package form state
  const [pkgName, setPkgName] = useState('');
  const [pkgServiceId, setPkgServiceId] = useState('');
  const [pkgSessions, setPkgSessions] = useState('4');
  const [pkgPrice, setPkgPrice] = useState('1500000');
  const [pkgOrigPrice, setPkgOrigPrice] = useState('1800000');
  const [pkgDays, setPkgDays] = useState('60');
  const [pkgDesc, setPkgDesc] = useState('');

  // Gift card form state
  const [giftBalance, setGiftBalance] = useState('500000');
  const [giftRecipient, setGiftRecipient] = useState('');
  const [giftBuyer, setGiftBuyer] = useState('');
  const [giftExpires, setGiftExpires] = useState('');

  const tenantCodes = discountCodes.filter((c) => c.tenantId === tenant.id);
  const tenantPackages = servicePackages.filter((p) => p.tenantId === tenant.id);
  const tenantGifts = giftCards.filter((g) => g.tenantId === tenant.id);

  const copyCode = (val: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(val).catch(() => undefined);
    }
    setCopiedCode(val);
    window.setTimeout(() => setCopiedCode((cur) => (cur === val ? null : cur)), 1600);
  };

  const handleAddCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveDiscountCode) return;
    const clean = normalizePromoCode(codeText);
    const numVal = Math.max(1, Math.round(Number(codeValue) || 0));
    if (clean.length < 3 || numVal <= 0) return;
    onSaveDiscountCode({
      id: `dc-${Date.now()}`,
      tenantId: tenant.id,
      code: clean,
      type: codeType,
      value: codeType === 'percent' ? Math.min(100, numVal) : numVal,
      ...(codeMinOrder ? { minOrderAmount: Math.max(0, Number(codeMinOrder) || 0) } : {}),
      ...(codeMaxUses ? { maxUses: Math.max(1, Number(codeMaxUses) || 1) } : {}),
      ...(codeExpires ? { expiresAt: codeExpires } : {}),
      ...(codeDesc.trim() ? { description: codeDesc.trim() } : {}),
      usedCount: 0,
      isActive: true,
      createdAt: new Date().toISOString(),
    });
    setCodeText('');
    setCodeDesc('');
  };

  const handleAddPackage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveServicePackage || pkgName.trim().length < 2) return;
    onSaveServicePackage({
      id: `pkg-${Date.now()}`,
      tenantId: tenant.id,
      name: pkgName.trim(),
      description: pkgDesc.trim(),
      ...(pkgServiceId ? { serviceId: pkgServiceId } : {}),
      sessionsCount: Math.max(2, Number(pkgSessions) || 2),
      price: Math.max(0, Number(pkgPrice) || 0),
      originalPrice: Math.max(0, Number(pkgOrigPrice) || 0),
      validityDays: Math.max(7, Number(pkgDays) || 30),
      isActive: true,
    });
    setPkgName('');
    setPkgDesc('');
  };

  const handleAddGift = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveGiftCard) return;
    const bal = Math.max(10_000, Math.round(Number(giftBalance) || 0));
    onSaveGiftCard({
      id: `gf-${Date.now()}`,
      tenantId: tenant.id,
      code: generateGiftCardCode('GFT'),
      initialBalance: bal,
      remainingBalance: bal,
      ...(giftRecipient.trim() ? { recipientName: giftRecipient.trim() } : {}),
      ...(giftBuyer.trim() ? { buyerName: giftBuyer.trim() } : {}),
      ...(giftExpires ? { expiresAt: giftExpires } : {}),
      status: 'active',
      createdAt: new Date().toISOString(),
    });
    setGiftRecipient('');
    setGiftBuyer('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50">
            تخفیف، پکیج و گیفت‌کارت
          </h1>
          <FieldInfoPopover
            title="تخفیف، پکیج و گیفت‌کارت"
            description={`ساخت کد تخفیف قابل اعمال در رزرو آنلاین، بسته‌های چندجلسه‌ای و کارت هدیه اعتباری برای «${tenant.name}».`}
          />
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 p-0.5 bg-white dark:bg-slate-900">
          {[
            { id: 'codes' as OffersSubTab, label: `کد تخفیف (${toPersianDigits(tenantCodes.length)})`, icon: <Tag className="w-3.5 h-3.5" /> },
            { id: 'packages' as OffersSubTab, label: `پکیج و اشتراک (${toPersianDigits(tenantPackages.length)})`, icon: <Layers className="w-3.5 h-3.5" /> },
            { id: 'gifts' as OffersSubTab, label: `گیفت‌کارت (${toPersianDigits(tenantGifts.length)})`, icon: <Gift className="w-3.5 h-3.5" /> },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                subTab === item.id
                  ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Discount Codes */}
      {subTab === 'codes' && (
        <section className="kk-surface rounded-2xl divide-y divide-slate-200/80 dark:divide-slate-800 overflow-hidden">
          <form onSubmit={handleAddCode} className="p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
              افزودن کد تخفیف جدید
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label htmlFor="dc-code" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  کد تخفیف (انگلیسی)
                </label>
                <input
                  id="dc-code"
                  type="text"
                  required
                  value={codeText}
                  onChange={(e) => setCodeText(e.target.value.toUpperCase())}
                  placeholder="مثلاً YALDA20"
                  dir="ltr"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono-num uppercase"
                />
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  حروف انگلیسی بزرگ و عدد، بدون فاصله.
                </p>
              </div>

              <div className="space-y-1">
                <label htmlFor="dc-type" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  نوع تخفیف
                </label>
                <select
                  id="dc-type"
                  value={codeType}
                  onChange={(e) => setCodeType(e.target.value as 'percent' | 'fixed')}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  <option value="percent">درصدی (%)</option>
                  <option value="fixed">مبلغ ثابت (تومان)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="dc-val" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {codeType === 'percent' ? 'درصد تخفیف' : 'مبلغ تخفیف (تومان)'}
                </label>
                <input
                  id="dc-val"
                  type="number"
                  min={1}
                  max={codeType === 'percent' ? 100 : undefined}
                  value={codeValue}
                  onChange={(e) => setCodeValue(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono-num"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="dc-max" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  سقف استفاده (تعداد)
                </label>
                <input
                  id="dc-max"
                  type="number"
                  min={1}
                  value={codeMaxUses}
                  onChange={(e) => setCodeMaxUses(e.target.value)}
                  placeholder="مثلاً ۵۰"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono-num"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="dc-min" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  حداقل مبلغ سفارش (تومان)
                </label>
                <input
                  id="dc-min"
                  type="number"
                  min={0}
                  value={codeMinOrder}
                  onChange={(e) => setCodeMinOrder(e.target.value)}
                  placeholder="اختیاری"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono-num"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="dc-exp" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  تاریخ انقضا (میلادی)
                </label>
                <input
                  id="dc-exp"
                  type="date"
                  value={codeExpires}
                  onChange={(e) => setCodeExpires(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono-num"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label htmlFor="dc-desc" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  توضیح کمپین (اختیاری)
                </label>
                <input
                  id="dc-desc"
                  type="text"
                  value={codeDesc}
                  onChange={(e) => setCodeDesc(e.target.value)}
                  placeholder="مثلاً تخفیف ویژه مشتریان جدید اینستاگرام"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!onSaveDiscountCode}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>ایجاد کد تخفیف</span>
            </button>
          </form>

          {tenantCodes.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              هنوز کد تخفیفی ثبت نشده است.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {tenantCodes.map((dc) => (
                <div key={dc.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num font-black text-sm text-teal-800 dark:text-blue-300" dir="ltr">
                        {dc.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyCode(dc.code)}
                        className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        aria-label={`کپی کد ${dc.code}`}
                      >
                        {copiedCode === dc.code ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {dc.type === 'percent' ? `${toPersianDigits(dc.value)}٪` : formatPersianPrice(dc.value)}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      مصرف: {toPersianDigits(dc.usedCount)}
                      {dc.maxUses ? ` از ${toPersianDigits(dc.maxUses)}` : ''}
                      {dc.expiresAt ? ` · انقضا: ${formatJalaliDate(dc.expiresAt)}` : ''}
                      {dc.description ? ` · ${dc.description}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSaveDiscountCode?.({ ...dc, isActive: !dc.isActive })}
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border cursor-pointer ${
                        dc.isActive
                          ? 'border-emerald-200 text-emerald-700 dark:border-emerald-800 dark:text-emerald-400'
                          : 'border-slate-200 text-slate-500 dark:border-slate-700'
                      }`}
                    >
                      {dc.isActive ? 'فعال' : 'غیرفعال'}
                    </button>
                    {onDeleteDiscountCode && (
                      <button
                        type="button"
                        onClick={() => onDeleteDiscountCode(dc.id)}
                        aria-label={`حذف کد ${dc.code}`}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Service Packages */}
      {subTab === 'packages' && (
        <section className="kk-surface rounded-2xl divide-y divide-slate-200/80 dark:divide-slate-800 overflow-hidden">
          <form onSubmit={handleAddPackage} className="p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
              ایجاد پکیج چندجلسه‌ای / اشتراک
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label htmlFor="pkg-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  عنوان پکیج
                </label>
                <input
                  id="pkg-name"
                  type="text"
                  required
                  value={pkgName}
                  onChange={(e) => setPkgName(e.target.value)}
                  placeholder="مثلاً اشتراک ماهانه ۴ جلسه اصلاح"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="pkg-svc" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  خدمت مرتبط (اختیاری)
                </label>
                <select
                  id="pkg-svc"
                  value={pkgServiceId}
                  onChange={(e) => setPkgServiceId(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  <option value="">همه خدمات</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="pkg-sessions" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  تعداد جلسات / نوبت
                </label>
                <input
                  id="pkg-sessions"
                  type="number"
                  min={2}
                  value={pkgSessions}
                  onChange={(e) => setPkgSessions(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono-num"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="pkg-orig" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  قیمت عادی مجموع (تومان)
                </label>
                <input
                  id="pkg-orig"
                  type="number"
                  min={0}
                  value={pkgOrigPrice}
                  onChange={(e) => setPkgOrigPrice(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono-num"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="pkg-price" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  قیمت فروش پکیج (تومان)
                </label>
                <input
                  id="pkg-price"
                  type="number"
                  min={0}
                  value={pkgPrice}
                  onChange={(e) => setPkgPrice(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono-num"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="pkg-days" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  مدت اعتبار (روز)
                </label>
                <input
                  id="pkg-days"
                  type="number"
                  min={7}
                  value={pkgDays}
                  onChange={(e) => setPkgDays(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono-num"
                />
              </div>

              <div className="space-y-1 sm:col-span-2 lg:col-span-3">
                <label htmlFor="pkg-desc" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  توضیحات پکیج
                </label>
                <input
                  id="pkg-desc"
                  type="text"
                  value={pkgDesc}
                  onChange={(e) => setPkgDesc(e.target.value)}
                  placeholder="مثلاً شامل ۴ جلسه اصلاح و استایل با اولویت انتخاب ساعت"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!onSaveServicePackage}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن پکیج</span>
            </button>
          </form>

          {tenantPackages.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              هنوز پکیج یا اشتراکی ثبت نشده است.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {tenantPackages.map((pkg) => {
                const sav = computePackageSavings(pkg.originalPrice, pkg.price);
                return (
                  <div key={pkg.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="space-y-0.5 min-w-0">
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        {pkg.name} · {toPersianDigits(pkg.sessionsCount)} جلسه
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        اعتبار: {toPersianDigits(pkg.validityDays)} روز
                        {sav.savingsPercent > 0 ? ` · صرفه‌جویی ${toPersianDigits(sav.savingsPercent)}٪` : ''}
                        {pkg.description ? ` · ${pkg.description}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-left tabular-nums">
                        <div className="font-black text-slate-900 dark:text-slate-50">
                          {formatPersianPrice(pkg.price)}
                        </div>
                        {pkg.originalPrice > pkg.price && (
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 line-through">
                            {formatPersianPrice(pkg.originalPrice)}
                          </div>
                        )}
                      </div>
                      {onDeleteServicePackage && (
                        <button
                          type="button"
                          onClick={() => onDeleteServicePackage(pkg.id)}
                          aria-label={`حذف پکیج ${pkg.name}`}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Gift Cards */}
      {subTab === 'gifts' && (
        <section className="kk-surface rounded-2xl divide-y divide-slate-200/80 dark:divide-slate-800 overflow-hidden">
          <form onSubmit={handleAddGift} className="p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
              صدور گیفت‌کارت اعتباری جدید
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label htmlFor="gf-bal" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  مبلغ اعتبار (تومان)
                </label>
                <input
                  id="gf-bal"
                  type="number"
                  min={10000}
                  step={50000}
                  required
                  value={giftBalance}
                  onChange={(e) => setGiftBalance(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono-num"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="gf-rec" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  نام هدیه‌گیرنده (اختیاری)
                </label>
                <input
                  id="gf-rec"
                  type="text"
                  value={giftRecipient}
                  onChange={(e) => setGiftRecipient(e.target.value)}
                  placeholder="مثلاً مهسا کریمی"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="gf-buyer" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  نام خریدار (اختیاری)
                </label>
                <input
                  id="gf-buyer"
                  type="text"
                  value={giftBuyer}
                  onChange={(e) => setGiftBuyer(e.target.value)}
                  placeholder="مثلاً آرش نادری"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="gf-exp" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  انقضا (اختیاری)
                </label>
                <input
                  id="gf-exp"
                  type="date"
                  value={giftExpires}
                  onChange={(e) => setGiftExpires(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono-num"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!onSaveGiftCard}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer"
            >
              <Gift className="w-4 h-4" />
              <span>صدور گیفت‌کارت با کد یکتا</span>
            </button>
          </form>

          {tenantGifts.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              هنوز گیفت‌کارتی صادر نشده است.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {tenantGifts.map((gf) => (
                <div key={gf.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num font-black text-sm text-amber-700 dark:text-amber-300" dir="ltr">
                        {gf.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyCode(gf.code)}
                        aria-label={`کپی کد گیفت‌کارت ${gf.code}`}
                        className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {copiedCode === gf.code ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                        موجودی: {formatPersianPrice(gf.remainingBalance)}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      مبلغ اولیه: {formatPersianPrice(gf.initialBalance)}
                      {gf.recipientName ? ` · برای: ${gf.recipientName}` : ''}
                      {gf.expiresAt ? ` · انقضا: ${formatJalaliDate(gf.expiresAt)}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold ${
                        gf.status === 'active' && gf.remainingBalance > 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {gf.status === 'active' && gf.remainingBalance > 0 ? 'فعال' : 'استفاده‌شده'}
                    </span>
                    {onDeleteGiftCard && (
                      <button
                        type="button"
                        onClick={() => onDeleteGiftCard(gf.id)}
                        aria-label={`حذف گیفت‌کارت ${gf.code}`}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
