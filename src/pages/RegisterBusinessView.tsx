import { memo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Store } from 'lucide-react';
import { BusinessCategory, UserRole } from '@/src/types/contracts';
import { hashPassword } from '@/src/lib/crypto';
import { isWeakOrDefaultPassword } from '@/src/lib/security';
import { IRAN_PROVINCES } from '@/src/lib/geo';
import { toPersianDigits } from '@/src/lib/booking';
import { RegistrationSuccessScreen } from '@/src/components/RegistrationSuccessScreen';
import { ValidatedInput } from '@/src/components/ValidatedInputs';
import {
  sanitizeSlugValue,
  validateStrictPhone,
  validateStrictSlug,
} from '@/src/lib/formValidation';
import { BreadcrumbTrail } from '@/src/components/BreadcrumbTrail';
import { SmartSelect } from '@/src/components/SmartSelectField';
import { SafeImage } from '@/src/components/SafeImage';
import { GRAPHICS_3D } from '@/src/data/defaults';

interface RegisterBusinessViewProps {
  categories: BusinessCategory[];
  onBack: () => void;
  onGoPlans: () => void;
  onEnterManagerPanel?: () => void;
  onRegisterBusiness: (payload: {
    name: string;
    phone: string;
    passwordHash: string;
    role: Exclude<UserRole, 'admin'>;
    businessName: string;
    businessSlug: string;
    categoryId: string;
    province: string;
    city: string;
    neighborhood: string;
    address: string;
    tagline: string;
    branchInviteCode?: string;
    branchLabel?: string;
    skipRedirect?: boolean;
  }) => { error?: string };
  visualImage?: string;
}

export const RegisterBusinessView = memo(function RegisterBusinessView({
  categories,
  onBack,
  onGoPlans,
  onEnterManagerPanel,
  onRegisterBusiness,
  visualImage,
}: RegisterBusinessViewProps) {
  const activeCats = categories.filter((c) => c.isActive);
  const provinceNames = Object.keys(IRAN_PROVINCES);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessSlug, setBusinessSlug] = useState('');
  const [categoryId, setCategoryId] = useState(activeCats[0]?.id ?? 'cat-barber');
  const [province, setProvince] = useState('تهران');
  const [city, setCity] = useState('تهران');
  const [neighborhood, setNeighborhood] = useState('');
  const [joinExistingBrand, setJoinExistingBrand] = useState(false);
  const [branchInviteCode, setBranchInviteCode] = useState('');
  const [branchLabel, setBranchLabel] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);

  const citiesForProvince = IRAN_PROVINCES[province] ?? [city];

  const validateStep1 = () => {
    if (ownerName.trim().length < 2) {
      setError('نام و نام خانوادگی مدیر را کامل وارد کنید.');
      return false;
    }
    const phoneCheck = validateStrictPhone(phone, { required: true });
    if (!phoneCheck.valid) {
      setError(phoneCheck.error ?? 'شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.');
      return false;
    }
    if (phoneCheck.normalized !== phone) {
      setPhone(phoneCheck.normalized);
    }
    if (password.trim().length < 8) {
      setError('رمز عبور باید حداقل ۸ کاراکتر باشد.');
      return false;
    }
    if (isWeakOrDefaultPassword(password)) {
      setError('این رمز عبور بیش از حد ساده یا پیش‌فرض است. یک رمز قوی‌تر انتخاب کنید.');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (businessName.trim().length < 2) {
      setError('نام کسب‌وکار را وارد کنید.');
      return false;
    }
    const slugCheck = validateStrictSlug(businessSlug, { required: true, minLength: 3 });
    const cleanSlug = slugCheck.normalized;
    const reservedSlugs = new Set([
      'www', 'kk', 'api', 'admin', 'mail', 'cdn', 'support', 'login', 'register', 'auth', 'plans', 'about', 'contact', 'business', 'businesses',
    ]);
    if (!slugCheck.valid || cleanSlug.length > 24 || reservedSlugs.has(cleanSlug)) {
      setError(slugCheck.error ?? 'شناسه انگلیسی باید ۳ تا ۲۴ حرف انگلیسی کوچک، عدد یا خط تیره باشد و جزو نام‌های رزروشده نباشد.');
      return false;
    }
    if (joinExistingBrand && branchInviteCode.trim().length < 4) {
      setError('کد دعوت برند مادر را صحیح وارد کنید یا گزینه اتصال به برند را بردارید.');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError('');

    if (step === 1) {
      if (validateStep1()) setStep(2);
      return;
    }
    if (step === 2) {
      if (validateStep2()) setStep(3);
      return;
    }
    if (neighborhood.trim().length < 2) {
      setError('نام محله را وارد کنید تا مشتریان راحت‌تر پیدایتان کنند.');
      return;
    }

    const cleanSlug = businessSlug.trim().toLowerCase();
    setIsSubmitting(true);
    try {
      const passwordHash = await hashPassword(password.trim());
      const result = onRegisterBusiness({
        name: ownerName.trim(),
        phone: phone.trim(),
        passwordHash,
        role: 'manager',
        businessName: businessName.trim(),
        businessSlug: cleanSlug,
        categoryId,
        province,
        city,
        neighborhood: neighborhood.trim(),
        address: `${province}، ${city}، ${neighborhood.trim()}`,
        tagline: 'رزرو آنلاین سریع و بدون معطلی',
        ...(joinExistingBrand && branchInviteCode.trim()
          ? {
              branchInviteCode: branchInviteCode.trim(),
              ...(branchLabel.trim() ? { branchLabel: branchLabel.trim() } : {}),
            }
          : {}),
        skipRedirect: true,
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      setIsDone(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      <BreadcrumbTrail
        items={[
          { label: 'خانه', href: '/', onClick: onBack },
          { label: 'ثبت کسب‌وکار جدید' },
        ]}
      />

      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-teal-700 dark:hover:text-blue-400 cursor-pointer"
      >
        <ArrowRight className="w-4 h-4" />
        <span>بازگشت به صفحه اصلی</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-4 space-y-5">
          <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[#EBEFF6] dark:bg-slate-800 ring-1 ring-slate-900/10 dark:ring-white/12 shadow-xs">
            <SafeImage
              src={visualImage || GRAPHICS_3D.storeLaunch}
              alt="تصویر سه‌بعدی ساخت صفحه اختصاصی و راه‌اندازی ویترین کسب‌وکار"
              className="w-full h-full object-cover"
            />
            <span className="absolute bottom-3 right-3 w-10 h-10 rounded-xl bg-teal-700/90 dark:bg-blue-500/90 backdrop-blur-md text-white dark:text-slate-950 flex items-center justify-center shadow-md">
              <Store className="w-5 h-5" />
            </span>
          </div>

          <div className="space-y-2.5">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-50 leading-[1.35]">
              کسب‌وکار خودت رو آنلاین کن
            </h1>
            <p className="text-sm leading-7 text-slate-600 dark:text-slate-400">
              فقط اطلاعات ضروری را در سه مرحله کوتاه وارد کن؛ بقیه جزئیات داخل پنل مدیریت آماده تکمیل است.
            </p>
          </div>

          <ul className="space-y-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300 border-t border-slate-200 dark:border-slate-800 pt-5">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0 mt-0.5" />
              <span>شروع با پلن رایگان بدون نیاز به پرداخت اولیه</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0 mt-0.5" />
              <span>تکمیل لوگو، گالری، آدرس دقیق و ساعات کاری داخل پنل</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0 mt-0.5" />
              <span>چیدمان کشیدنی و رهاکردنی بخش‌های صفحه اختصاصی</span>
            </li>
          </ul>

          <button
            type="button"
            onClick={onGoPlans}
            className="text-xs font-semibold text-teal-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>مشاهده و مقایسه پلن‌های اشتراک</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="lg:col-span-8 kk-surface rounded-2xl p-6 sm:p-8">
          {isDone ? (
            <RegistrationSuccessScreen
              title={`تبریک! صفحه «${businessName.trim()}» ساخته شد`}
              subtitle={`لینک اختصاصی شما روی ${businessSlug.trim().toLowerCase()}.keykhalie.ir فعال است.`}
              hint="اطلاعات اختیاری مثل نشانی دقیق، شعار صفحه، لوگو، گالری نمونه‌کارها، ساعات کاری و ترتیب نمایش بخش‌ها را می‌توانید در هر زمان داخل پنل مدیریت کامل کنید."
              buttonLabel="ورود به پنل مدیریت"
              onContinue={() => {
                if (onEnterManagerPanel) onEnterManagerPanel();
                else onBack();
              }}
            />
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Progress Indicator */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                  <span>مرحله {toPersianDigits(step)} از ۳</span>
                  <span className="text-teal-700 dark:text-blue-400">
                    {step === 1
                      ? 'اطلاعات مدیر و ورود'
                      : step === 2
                        ? 'هویت و آدرس صفحه'
                        : 'موقعیت کسب‌وکار'}
                  </span>
                </div>
                <div className="flex gap-2">
                  {[1, 2, 3].map((num) => (
                    <span
                      key={num}
                      className={`h-2 flex-1 rounded-full transition-colors ${
                        num <= step
                          ? 'bg-teal-700 dark:bg-blue-500'
                          : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900/60 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
                  {error}
                </div>
              )}

              {step === 1 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        نام و نام خانوادگی (الزامی)
                      </label>
                      <input
                        type="text"
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        autoComplete="name"
                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                    <ValidatedInput
                      kind="phone"
                      label="شماره موبایل (الزامی)"
                      required
                      value={phone}
                      onChange={setPhone}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      رمز عبور مطمئن (حداقل ۸ کاراکتر)
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                      dir="ltr"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        نام کسب‌وکار (الزامی)
                      </label>
                      <input
                        type="text"
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        دسته‌بندی شغلی (الزامی)
                      </label>
                      <SmartSelect
                        value={categoryId}
                        title="انتخاب دسته‌بندی شغلی"
                        searchable
                        onChange={(val) => setCategoryId(val)}
                        options={activeCats.map((cat) => ({
                          value: cat.id,
                          label: cat.name,
                        }))}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      شناسه انگلیسی لینک اختصاصی (الزامی)
                    </label>
                    <div className="flex items-center rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 overflow-hidden" dir="ltr">
                      <input
                        type="text"
                        value={businessSlug}
                        onChange={(e) => setBusinessSlug(sanitizeSlugValue(e.target.value))}
                        className="flex-1 bg-transparent px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
                      />
                      <span className="px-3 py-2.5 text-xs text-slate-500 border-l border-slate-200 dark:border-slate-700 font-mono-num">
                        .keykhalie.ir
                      </span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
                    <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-800 dark:text-slate-100">
                      <input
                        type="checkbox"
                        checked={joinExistingBrand}
                        onChange={(e) => setJoinExistingBrand(e.target.checked)}
                        className="w-4 h-4 accent-teal-700 dark:accent-blue-500 rounded"
                      />
                      <span>این صفحه شعبه جدید یک برند موجود در کی خالیه است (اتصال با کد دعوت)</span>
                    </label>
                    {joinExistingBrand && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div className="space-y-1">
                          <label htmlFor="reg-invite-code" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                            کد دعوت برند مادر (مثلاً KKB-XXXXXX)
                          </label>
                          <input
                            id="reg-invite-code"
                            type="text"
                            dir="ltr"
                            value={branchInviteCode}
                            onChange={(e) => setBranchInviteCode(e.target.value.toUpperCase())}
                            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm font-mono-num text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label htmlFor="reg-branch-label" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                            عنوان کوتاه شعبه (اختیاری)
                          </label>
                          <input
                            id="reg-branch-label"
                            type="text"
                            value={branchLabel}
                            onChange={(e) => setBranchLabel(e.target.value)}
                            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        استان (الزامی)
                      </label>
                      <SmartSelect
                        value={province}
                        title="انتخاب استان"
                        searchable
                        onChange={(next) => {
                          setProvince(next);
                          setCity(IRAN_PROVINCES[next]?.[0] ?? next);
                        }}
                        options={provinceNames.map((p) => ({
                          value: p,
                          label: p,
                        }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        شهر (الزامی)
                      </label>
                      <SmartSelect
                        value={city}
                        title="انتخاب شهر"
                        searchable
                        onChange={(val) => setCity(val)}
                        options={citiesForProvince.map((c) => ({
                          value: c,
                          label: c,
                        }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        محله (الزامی)
                      </label>
                      <input
                        type="text"
                        value={neighborhood}
                        onChange={(e) => setNeighborhood(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    نشانی دقیق، شعار صفحه، لوگو و گالری را بعد از ساخت حساب می‌توانید داخل پنل مدیریت تکمیل کنید.
                  </p>
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                {step > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setStep((prev) => (prev === 3 ? 2 : 1));
                    }}
                    className="min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 px-5 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    مرحله قبل
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 min-h-[46px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 disabled:opacity-60 text-white dark:text-slate-950 py-3 text-sm font-bold transition-colors cursor-pointer"
                >
                  {isSubmitting
                    ? 'در حال ساخت صفحه کسب‌وکار...'
                    : step < 3
                      ? 'ادامه به مرحله بعد'
                      : 'ساخت صفحه کسب‌وکار'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
});

