# وضعیت فنی و واقعی پروژه کی خالیه (`PROJECT_STATUS.md`)

این گزارش به‌صورت کاملاً شفاف وضعیت فعلی فایل‌ها و قابلیت‌ها را در محیط پیش‌نمایش فعلی در برابر محیط استقرار نهایی مشخص می‌کند.

## ۱. آنچه هم‌اکنون در رابط کاربری (Live Preview روی Vite) پیاده‌سازی و فعال است
- **رابط کاربری ماژولار و سریع (React 19 + TypeScript + Tailwind CSS v4)** روی پورت ۳۰۰۰ (`src/`):
  - **۱۴ صفحه و بخش کلیدی تماماً با `React.memo` و Code-Splitting (`React.lazy`)**: صفحه اصلی داده‌محور (`HomeView`) با بخش‌های سه‌بعدی ایزومتریک + نقشه + تب‌های تعاملی + راهنماها (`GuidesSection`)، دایرکتوری کسب‌وکارها (`BusinessesDirectoryView`)، پروفایل کسب‌وکار (`TenantProfileView` با گالری/نظرات/سایدبار رزرو/درگاه و رسید)، مقالات (`ArticlesView`, `ArticleDetailView`)، ثبت‌نام کسب‌وکار (`RegisterBusinessView`)، پلن‌ها (`PlansView`)، درباره ما (`AboutView`)، تماس با ما (`ContactView`) و صفحات سفارشی (`CustomPageView`).
  - **موتور رزرو منبع‌محور (`src/lib/booking.ts`)**: پشتیبانی از چند منبع و ظرفیت همزمان (`BookingResource`)، بازه‌های استراحت روزانه (`breakStart`/`breakEnd`)، بافر بین نوبت‌ها (`bufferMinutes`)، روزهای تعطیل اختصاصی (`holidayDates`) و کنترل کامل تداخل.
  - **پنل‌های سهگانه هم‌تراز (`CustomerPanelView`، `ManagerPanelView`، `AdminPanelView`)**: مجهز به تب‌های Lazy، `SmartSelect`/`SmartMultiSelect`/`Combobox`، ورودی‌های اعتبارسنجی‌شده (`ValidatedInputs`)، `OtpInput`، `FieldInfoPopover` و ناوبری پرتالی `MobileBottomTabBar`.
  - **کنترل کامل ظاهر و محتوای بصری از CMS ادمین (`AdminCmsTab` + `AdminVisualSectionsEditor`)**: ویرایش متن‌ها، تب‌های امکانات (`featureTabs`)، کارت ۳بعدی نوبت (`bookingBoard`)، سناریوهای صفحه اصلی (`heroScenarios`)، اسلات‌های تصویری (`mediaSlots`) و تصویر مراحل نقشه راه (`roadmap.steps[].imageUrl`) به همراه ویرایش کامل اصناف (`AdminCategoryEditModal`).
  - **سئو و PWA آماده ایندکس**: `<BreadcrumbTrail />`، متاتگ‌های پویا (`useDocumentSeoSync`)، `Schema.org` JSON-LD، `public/robots.txt`، `public/sitemap.xml`، `public/llms.txt`، `manifest.webmanifest` و بهینه‌سازی ۴۴ فایل WebP زیر ۱۲۰ کیلوبایت در `public/images/`.
  - **تضمین کیفیت خودکار (`scripts/site-audit.mjs`)**: بررسی یکپارچه با `npm run audit` (تست سریع امنیتی/سئو/باندل/وردپرس) و `npm run verify` (ممیزی کامل + TypeScript + ۱۱۲ تست واحد + بیلد بدون هشدار).

## ۲. کدهای پیاده‌سازی‌شده آماده اجرا روی سرور (نیازمند VPS دارای PHP/MySQL/Next.js)
- **افزونه WordPress (`wordpress-plugin/keykhalie-core/`)**:
  - مایگریشن جداول MySQL (`class-kk-migrations.php` نسخه `1.1.0`)
  - احراز هویت و نقش‌های WordPress (`class-kk-auth.php`)
  - موتور رزرو تراکنشی با قفل MySQL (`class-kk-booking-engine.php`)
  - اندپوینت‌های کامل REST (`class-kk-rest-api.php`)، همگام‌سازی و پاک‌سازی کامل بخش‌های بصری CMS (`class-kk-wp-sync.php`)، امنیت و لاگ ممیزی (`class-kk-security.php`) و پنل پیشخوان وردپرس (`class-kk-admin-page.php`).
- **لایه Next.js BFF & SSR (`deploy/nextjs-blueprint/`)**:
  - کوکی امضاشده `HttpOnly` (`lib/session.ts`)، مسیرهای `/api/auth/{login,register,logout,me}/route.ts`، پروکسی `/api/kk/[...path]/route.ts` با CSRF Protection و Rate Limiting، میان‌افزار ساب‌دامین (`middleware.ts`) و **اسکلت اولیه صفحات SSR** (`app/page.tsx`, `app/business/[slug]/page.tsx`) که هنگام انتقال نهایی روی سرور با طراحی کامل فرانت‌اند هم‌تراز می‌شود.
- **زیرساخت Ubuntu VPS (`deploy/`)**: Nginx Wildcard Config, PM2 Ecosystem, `server-bootstrap.sh`, `deploy-update.sh`, `backup-restore.sh`.

## ۳. وضعیت دقیق احراز هویت، دیتابیس و درگاه پرداخت در محیط پیش‌نمایش
- **محیط Preview فعلی**: در کانتینر فعلی PHP، MySQL و سرور Next.js اجرا نمی‌شوند؛ Vite اپلیکیشن SPA را روی پورت ۳۰۰۰ سرو می‌کند و احراز هویت/ذخیره‌سازی در حالت `preview-sandbox` با PBKDF2-SHA256 و `localStorage` انجام می‌شود و پرداخت آنلاین/پیامک OTP به‌صورت شبیه‌ساز نمایشی علامت‌گذاری شده‌اند.
- **محیط Production VPS**: با راه‌اندازی سرور و تنظیم متغیرهای `.env.local`، احراز هویت به کوکی `HttpOnly` + WordPress، ذخیره‌سازی به MySQL، آپلود تصاویر به WordPress Media Library، ارسال پیامک/درگاه پرداخت واقعی و رندر عمومی به Next.js SSR منتقل می‌شود.

