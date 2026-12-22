import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Store } from 'lucide-react';
import { BusinessCategory, UserRole } from '@/src/types/contracts';
import { hashPassword } from '@/src/lib/crypto';
import { isWeakOrDefaultPassword } from '@/src/lib/security';
import { IRAN_PROVINCES } from '@/src/lib/geo';

interface RegisterBusinessViewProps {
  categories: BusinessCategory[];
  onBack: () => void;
  onGoPlans: () => void;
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
  }) => { error?: string };
}

export function RegisterBusinessView({
  categories,
  onBack,
  onGoPlans,
  onRegisterBusiness,
}: RegisterBusinessViewProps) {
  const activeCats = categories.filter((c) => c.isActive);
  const provinceNames = Object.keys(IRAN_PROVINCES);

  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessSlug, setBusinessSlug] = useState('');
  const [categoryId, setCategoryId] = useState(activeCats[0]?.id ?? 'cat-barber');
  const [province, setProvince] = useState('تهران');
  const [city, setCity] = useState('تهران');
  const [neighborhood, setNeighborhood] = useState('');
  const [address, setAddress] = useState('');
  const [tagline, setTagline] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const citiesForProvince = IRAN_PROVINCES[province] ?? [city];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError('');

    if (ownerName.trim().length < 2) {
      setError('نام و نام خانوادگی مدیر را کامل وارد کنید.');
      return;
    }
    if (!/^09\d{9}$/.test(phone.trim())) {
      setError('شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.');
      return;
    }
    if (password.trim().length < 8) {
      setError('رمز عبور باید حداقل ۸ کاراکتر باشد.');
      return;
    }
    if (isWeakOrDefaultPassword(password)) {
      setError('این رمز عبور بیش از حد ساده یا پیش‌فرض است. یک رمز قوی‌تر انتخاب کنید.');
      return;
    }
    if (businessName.trim().length < 2) {
      setError('نام کسب‌وکار را وارد کنید.');
      return;
    }
    const cleanSlug = businessSlug.trim().toLowerCase();
    const reservedSlugs = new Set([
      'www', 'kk', 'api', 'admin', 'mail', 'cdn', 'support', 'login', 'register', 'auth', 'plans', 'about', 'contact', 'business', 'businesses',
    ]);
    if (!/^[a-z0-9][a-z0-9-]{2,23}$/.test(cleanSlug) || reservedSlugs.has(cleanSlug)) {
      setError('شناسه انگلیسی باید ۳ تا ۲۴ حرف انگلیسی کوچک، عدد یا خط تیره باشد و جزو نام‌های رزروشده نباشد.');
      return;
    }
    if (neighborhood.trim().length < 2) {
      setError('نام محله را وارد کنید تا مشتریان راحت‌تر پیدایتان کنند.');
      return;
    }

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
        address: address.trim() || `${province}، ${city}، ${neighborhood.trim()}`,
        tagline: tagline.trim() || 'رزرو آنلاین سریع و بدون معطلی',
      });
      if (result.error) {
        setError(result.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-400 cursor-pointer"
      >
        <ArrowRight className="w-4 h-4" />
        <span>بازگشت به صفحه اصلی</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Info Side */}
        <div className="lg:col-span-4 space-y-6">
          <div className="space-y-3">
            <span className="w-11 h-11 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center">
              <Store className="w-5 h-5" />
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-50 leading-[1.35]">
              کسب‌وکار خودت رو آنلاین کن
            </h1>
            <p className="text-sm leading-7 text-slate-600 dark:text-slate-400">
              در چند دقیقه صفحه اختصاصی خودت را بساز، ساعات کاری و خدماتت را بچین و بدون تماس‌های تکراری نوبت بگیر.
            </p>
          </div>

          <ul className="space-y-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300 border-t border-slate-200 dark:border-slate-800 pt-5">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
              <span>شروع با پلن رایگان بدون نیاز به پرداخت اولیه</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
              <span>تقویم دقیق و جلوگیری خودکار از تداخل نوبت‌ها</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
              <span>نمایش روی نقشه و جستجوی محلی برای جذب مشتری اطراف</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
              <span>امکان ارتقا به امکانات پیشرفته در هر زمان</span>
            </li>
          </ul>

          <button
            type="button"
            onClick={onGoPlans}
            className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>مشاهده و مقایسه پلن‌های اشتراک</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Form Side */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6"
        >
          {error && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900/60 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              اطلاعات مدیر و حساب کاربری
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  نام و نام خانوادگی
                </label>
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  autoComplete="name"
                  placeholder="مثلاً علی رضایی"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  شماره موبایل
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete="tel"
                  placeholder="09123456789"
                  dir="ltr"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                رمز عبور (حداقل ۸ کاراکتر)
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="رمز عبور مطمئن انتخاب کنید"
                dir="ltr"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              مشخصات کسب‌وکار
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  نام کسب‌وکار
                </label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="مثلاً آرایشگاه مدرن آرش"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  دسته‌بندی شغلی
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none cursor-pointer"
                >
                  {activeCats.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  شناسه انگلیسی صفحه (برای لینک اختصاصی)
                </label>
                <input
                  type="text"
                  value={businessSlug}
                  onChange={(e) => setBusinessSlug(e.target.value)}
                  placeholder="مثلاً arash-studio"
                  dir="ltr"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  توضیح کوتاه (شعار صفحه)
                </label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="مثلاً اصلاح دقیق بدون معطلی"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  استان
                </label>
                <select
                  value={province}
                  onChange={(e) => {
                    const next = e.target.value;
                    setProvince(next);
                    setCity(IRAN_PROVINCES[next]?.[0] ?? next);
                  }}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none cursor-pointer"
                >
                  {provinceNames.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  شهر
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none cursor-pointer"
                >
                  {citiesForProvince.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  محله
                </label>
                <input
                  type="text"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="مثلاً ونک یا سعادت‌آباد"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                نشانی دقیق
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="خیابان، کوچه، پلاک یا طبقه"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 disabled:opacity-60 text-white dark:text-slate-950 py-3.5 text-sm font-bold transition-colors cursor-pointer"
          >
            {isSubmitting ? 'در حال ساخت صفحه کسب‌وکار...' : 'ثبت کسب‌وکار و ورود به پنل مدیریت'}
          </button>
        </form>
      </div>
    </div>
  );
}
