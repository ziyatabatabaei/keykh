# وضعیت فنی و واقعی پروژه کی خالیه (`PROJECT_STATUS.md`)

این گزارش به‌صورت کاملاً شفاف وضعیت فعلی فایل‌ها و قابلیت‌ها را در محیط پیش‌نمایش فعلی در برابر محیط استقرار نهایی مشخص می‌کند.

## ۱. آنچه هم‌اکنون در رابط کاربری (Live Preview روی Vite) پیاده‌سازی و فعال است
- **رابط کاربری کامل (React 19 + TypeScript + Tailwind CSS v4)** روی پورت ۳۰۰۰ (`src/`):
  - صفحه اصلی داده‌محور (`HomeView`), دایرکتوری کسب‌وکارها و فیلتر جغرافیایی (`BusinessesDirectoryView`), صفحه پروفایل کسب‌وکار (`TenantProfileView`), ثبت‌نام کسب‌وکار (`RegisterBusinessView`), مقایسه پلن‌ها (`PlansView`), درباره ما (`AboutView`), تماس با ما (`ContactView`) و صفحات سفارشی (`CustomPageView`).
  - **موتور رزرو منبع‌محور (`src/lib/booking.ts`)**: پشتیبانی از چند منبع و ظرفیت همزمان (`BookingResource`), بازه‌های استراحت روزانه (`breakStart`/`breakEnd`), بافر بین نوبت‌ها (`bufferMinutes`), روزهای تعطیل اختصاصی (`holidayDates`) و کنترل کامل تداخل.
  - **پنل مشتری (`CustomerPanelView.tsx`)**: نمایش نوبت‌ها، جایگاه صف، ثبت نظر و امتیاز پس از تکمیل، درخواست لیست انتظار و **تغییر زمان نوبت (Reschedule)** با کنترل خودکار اسلات آزاد.
  - **پنل مدیر کسب‌وکار (`ManagerPanelView.tsx`)**: مدیریت خدمات، منابع و ظرفیت‌ها، ساعات کاری + استراحت + تعطیلات، جابجایی ساعت نوبت‌ها، گالری، شخصی‌سازی ظاهر/پالت/لوگو/کاور و تیکت پشتیبانی.
  - **پنل ادمین کل (`AdminPanelView.tsx`)**: مدیریت کسب‌وکارها، پلن‌ها، `featureOverrides` و `limitOverrides` هر کسب‌وکار، کلید سراسری قابلیت‌ها (`globallyEnabled`), ویرایش محتوای سایت، هدر/فوتر و پاسخ به تیکت‌ها و پیام‌های تماس.
  - **ساختار API-First (`src/lib/apiClient.ts`, `src/lib/mediaStorage.ts`)**: آماده اتصال مستقیم به `/api/kk/*` و `/api/auth/*`؛ در نبود سرور WordPress با `preview-sandbox` و `localStorage` به صورت امن کار می‌کند.

## ۲. کدهای پیاده‌سازی‌شده آماده اجرا روی سرور (نیازمند VPS دارای PHP/MySQL/Next.js)
- **افزونه WordPress (`wordpress-plugin/keykhalie-core/`)**:
  - مایگریشن جداول MySQL (`class-kk-migrations.php` نسخه `1.1.0`)
  - احراز هویت و نقش‌های WordPress (`class-kk-auth.php`)
  - موتور رزرو تراکنشی با قفل MySQL (`class-kk-booking-engine.php`)
  - اندپوینت‌های کامل REST (`class-kk-rest-api.php`)، همگام‌سازی CMS (`class-kk-wp-sync.php`)، امنیت و لاگ ممیزی (`class-kk-security.php`) و پنل پیشخوان وردپرس (`class-kk-admin-page.php`).
- **لایه Next.js BFF & SSR (`deploy/nextjs-blueprint/`)**:
  - کوکی امضاشده `HttpOnly` (`lib/session.ts`)، مسیرهای `/api/auth/{login,register,logout,me}/route.ts`, پروکسی `/api/kk/[...path]/route.ts` با پشتیبانی Multipart Upload و CSRF Protection، میان‌افزار ساب‌دامین (`middleware.ts`) و صفحات SSR نمونه (`app/page.tsx`, `app/business/[slug]/page.tsx`).
- **زیرساخت Ubuntu VPS (`deploy/`)**: Nginx Wildcard Config, PM2 Ecosystem, `server-bootstrap.sh`, `deploy-update.sh`, `backup-restore.sh`.

## ۳. وضعیت دقیق احراز هویت، دیتابیس و درگاه پرداخت در محیط پیش‌نمایش
- **محیط Preview فعلی**: در کانتینر فعلی PHP، MySQL و سرور Next.js اجرا نمی‌شوند؛ Vite اپلیکیشن SPA را روی پورت ۳۰۰۰ سرو می‌کند و احراز هویت/ذخیره‌سازی در حالت `preview-sandbox` با PBKDF2-SHA256 و `localStorage` انجام می‌شود و پرداخت آنلاین به‌صورت شبیه‌ساز نمایشی علامت‌گذاری شده است.
- **محیط Production VPS**: با راه‌اندازی سرور و تنظیم متغیرهای `.env.local`، احراز هویت به کوکی `HttpOnly` + WordPress، ذخیره‌سازی به MySQL، آپلود تصاویر به WordPress Media Library و رندر عمومی به Next.js SSR منتقل می‌شود.
