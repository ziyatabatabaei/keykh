# وضعیت فنی و واقعی پروژه کی خالیه (`PROJECT_STATUS.md`)

این گزارش به‌صورت کاملاً شفاف وضعیت فعلی فایل‌ها و قابلیت‌ها را در محیط پیش‌نمایش فعلی در برابر محیط استقرار نهایی مشخص می‌کند.

## ۱. آنچه هم‌اکنون در رابط کاربری (Live Preview روی Vite) پیاده‌سازی و فعال است
- **رابط کاربری ماژولار و سریع (React 19 + TypeScript + Tailwind CSS v4)** روی پورت ۳۰۰۰ (`src/`):
  - **۱۴ صفحه و بخش کلیدی تماماً با `React.memo` و Code-Splitting (`React.lazy`)**: صفحه اصلی داده‌محور (`HomeView` شامل میان‌بر «الان چه کسی خالیه؟» به `LiveFreeNowRadar`)، دایرکتوری کسب‌وکارها (`BusinessesDirectoryView`)، پروفایل کسب‌وکار (`TenantProfileView` با گالری/نظرات/سایدبار رزرو/فرم پذیرش/پیشنهاد ساعت‌های جایگزین/مسیریابی چندنقشه‌ای نشان، بلد، ویز و گوگل‌مپ/درگاه و رسید)، مقالات (`ArticlesView`, `ArticleDetailView`)، ثبت‌نام کسب‌وکار (`RegisterBusinessView` با انتخاب ساختار تک‌شعبه‌ای/چندشعبه‌ای و کد دعوت شعبه)، پلن‌ها (`PlansView` با دسته‌بندی ۷گروهه و ۹۶ قابلیت)، درباره ما (`AboutView`)، تماس با ما (`ContactView`) و ۴ صفحه قانونی (`terms`, `privacy`, `refund-policy`, `collaboration-guide`).
  - **موتور رزرو منبع‌محور (`src/lib/booking.ts` + `src/lib/smartAlternatives.ts`)**: پشتیبانی از چند منبع و ظرفیت همزمان (`BookingResource`)، رزرو گروهی/کنارهمی مشروط به پلن، بازه‌های استراحت روزانه، بافر بین نوبت‌ها، روزهای تعطیل اختصاصی، فرم پیش‌رزرو متصل به پاسپورت خدمات و کنترل کامل تداخل.
  - **ساختار چندشعبه‌ای و RBAC داینامیک (فازهای ۱ تا ۳)**: تفکیک کامل کسب‌وکار تک‌شعبه‌ای و چندشعبه‌ای (`single` / `multi_branch`)، سوییچر شعبه (`ManagerBranchSwitcher`)، تعریف نقش‌ها (`RolePermissionsEditor`)، مدیریت اعضای شعبه (`BranchTeamMembersCard`)، کد دعوت/لینک شعبه/تایید یا لغو لینک، کپی و همگام‌سازی گزینشی خدمات، حاکمیت برند و نشان تایید ادمین (`AdminTenantsTab`, `AdminBranchActionsModal`).
  - **پنل‌های سه‌گانه هم‌تراز و بازچینی‌شده (`CustomerPanelView`، `ManagerPanelView`، `AdminPanelView`)**:
    - پنل مشتری شامل تب‌های `wallet`، `passport` (با دو زیرتب «سوابق و پاسپورت خدمات» و «لیست انتظار من»)، نوبت‌ها، علاقه‌مندی‌ها و پروفایل.
    - پنل مدیر با انتقال طراح استند NFC (`NfcStandDesignerCard`) به تب `qr`، انتقال صف حضوری زنده (`WalkInLiveQueueCard`) به تب نوبت‌ها، برچسب پویای `ساختار و تیم` / `شعب و تیم`، قفل دسترسی `hasFeature(...)` روی ۷ قابلیت رشد و قفل تایید دامنه سفارشی (`CustomDomainSettingsCard` در `manager/`).
    - پنل ادمین با ۳ گروه منوی دسکتاپ (`مدیریت پلتفرم`، `فروش و ساختار`، `محتوا و ظاهر`)، تایید/رد دامنه اختصاصی کسب‌وکارها (`AdminDomainApprovalRow`) و نمایش لاگ ممیزی.
  - **پاک‌سازی ساختار کد**: حذف ۱۰۱ فایل تکراری سطح ریشه در `src/components/*.tsx` و نگهداشت تمام ماژول‌ها زیر سقف خطی معماری.
  - **سئو و PWA آماده ایندکس**: `<BreadcrumbTrail />`، متاتگ‌های پویا (`useDocumentSeoSync`)، `Schema.org` JSON-LD، `public/robots.txt`، `public/sitemap.xml`، `public/llms.txt`، `manifest.webmanifest` و بهینه‌سازی فایل‌های WebP زیر ۱۲۰ کیلوبایت در `public/images/`.
  - **تضمین کیفیت خودکار (`scripts/site-audit.mjs`)**: بررسی یکپارچه با `npm run audit` (ممیزی سریع امنیتی/سئو/باندل/وردپرس) و `npm run verify` (ممیزی کامل + TypeScript + تست‌های واحد `tests/core.test.ts` + بیلد بدون هشدار).

## ۲. کدهای پیاده‌سازی‌شده آماده اجرا روی سرور (نیازمند VPS دارای PHP/MySQL/Next.js)
- **افزونه WordPress (`wordpress-plugin/keykhalie-core/`)**:
  - مایگریشن جداول MySQL (`class-kk-migrations.php` نسخه `1.2.0` شامل `role_id`، `permissions_json` و `branch_label` در `kk_tenant_memberships`)
  - احراز هویت و نقش‌های WordPress (`class-kk-auth.php`)
  - موتور رزرو تراکنشی با قفل MySQL (`class-kk-booking-engine.php`)
  - اندپوینت‌های کامل REST (`class-kk-rest-api.php`) با گارد عدم خودتاییدی `_kk_custom_domain_status`
  - API مدیریت چندشعبه‌ای و حاکمیت برند (`class-kk-branch-api.php`) — ۱۲ مسیر برای شعب، کد دعوت، اعضا، همگام‌سازی، سلامت و لاگ ممیزی
  - API رشد، کیف پول، پیامک، پاسپورت خدمات و صف حضوری (`class-kk-growth-api.php`) — همگام با `KK_Security::get_actor_context()` (پشتیبانی از BFF نکست‌جی‌اس)، `KK_Security::get_actor_tenant_role()`، مجوز `action:manage_appointments` برای اپراتور صف/چک‌این/تاخیر، اندپوینت احرازهویت‌شده `GET /tenants/{id}/growth-snapshot` و خروجی عمومی امن `tenantGrowth` در `/bootstrap`
  - همگام‌سازی و پاک‌سازی کامل بخش‌های بصری CMS (`class-kk-wp-sync.php`)، امنیت و لاگ ممیزی (`class-kk-security.php`) و پنل پیشخوان وردپرس (`class-kk-admin-page.php`).
- **لایه Next.js BFF & SSR (`deploy/nextjs-blueprint/`)**:
  - کوکی امضاشده `HttpOnly` (`lib/session.ts`)، مسیرهای `/api/auth/{login,register,logout,me}/route.ts`، پروکسی `/api/kk/[...path]/route.ts` با CSRF Protection و Rate Limiting، میان‌افزار ساب‌دامین و دامنه اختصاصی (`middleware.ts`).
  - صفحات SSR (`app/page.tsx` و `app/business/[slug]/page.tsx`) شامل `WebSite` + `SearchAction` و `LocalBusiness` + `GeoCoordinates` + `sameAs` + `branchOf`، پشتیبانی از canonical و نمایش `customDomain` فعال، دکمه‌های مسیریابی چندنقشه‌ای (نشان، بلد، ویز و گوگل‌مپ)، نمایش صف حضوری زنده عمومی (بدون شماره تماس)، لینک‌های امن کانال‌های خارجی و فوتر لینک‌های قانونی.
- **زیرساخت Ubuntu VPS (`deploy/`)**: Nginx Wildcard Config, PM2 Ecosystem, `server-bootstrap.sh`, `deploy-update.sh`, `backup-restore.sh`.

## ۳. وضعیت دقیق احراز هویت، دیتابیس، PHP و درگاه پرداخت در محیط پیش‌نمایش
- **محیط Preview فعلی**: در کانتینر فعلی PHP، MySQL و سرور Next.js اجرا نمی‌شوند (فایل‌های PHP و Next.js blueprint تنها به‌صورت ایستا بررسی و تست می‌شوند). Vite اپلیکیشن SPA را روی پورت ۳۰۰۰ سرو می‌کند و احراز هویت/ذخیره‌سازی در حالت `preview-sandbox` با PBKDF2-SHA256 و `localStorage` انجام می‌شود و پرداخت آنلاین، پیامک OTP و اتصال DNS/SSL دامنه‌های اختصاصی شبیه‌سازی نمایشی هستند.
- **محیط Production VPS**: با راه‌اندازی سرور و تنظیم متغیرهای `.env.local`، احراز هویت به کوکی `HttpOnly` + WordPress، ذخیره‌سازی به MySQL، آپلود تصاویر به WordPress Media Library، ارسال پیامک/درگاه پرداخت واقعی، صدور SSL دامنه‌های اختصاصی و رندر عمومی به Next.js SSR منتقل می‌شود.
