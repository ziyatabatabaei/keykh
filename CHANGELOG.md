# تاریخچه تغییرات (`CHANGELOG.md`)

## [1.1.1-p59] - 2026-12-28
### بهینه‌سازی معماری، طراحی بصری سهبعدی، سئو، هم‌ترازی WordPress و ممیزی خودکار
- **جداسازی باندل و ماژولارسازی کامل (Phases 48–51)**:
  - استخراج تب‌ها و بخش‌های سنگین پنل‌ها و پروفایل کسب‌وکار در کامپوننت‌های مستقل با `React.lazy` و `React.memo` در تمام ۱۴ صفحه (`src/pages/`).
  - جداسازی کامل داده‌های پیش‌فرض (`src/data/defaults.ts`) و لایه سبک ذخیره‌سازی (`src/lib/storage.ts`) از `seed.ts` و انتقال `gsap` و `three` به بارگذاری پویا.
  - اجرای کامل قانون **Zero-Truncation**، ناوبری پرتالی `100dvh`، `SmartSelect`/`ValidatedInputs`، `OtpInput` + WebOTP و ارتقای سئو (`<BreadcrumbTrail />`، متای پویا، `llms.txt`, `sitemap.xml`, `robots.txt`).
- **ارتقای بصری و ویرایش‌پذیری ادمین (Phases 52–56)**:
  - تولید تصاویر editorial و ۱۰ رندر سه‌بعدی ایزومتریک WebP (همگی زیر ۱۲۰ کیلوبایت)، بازطراحی کارت رزرو سه‌بعدی چرخان، کاشی‌های دسته‌بندی با micro-animation، نوارهای تمام‌عرض متناوب و رفع کامل مشکل تیترهای lazy و ارتفاع تب‌ها در موبایل.
  - افزودن تنظیمات کامل بخش‌های بصری در `SiteConfig` (`featureTabs`, `bookingBoard`, `heroScenarios`, `mediaSlots`, `roadmap.steps[].imageUrl`) و مدال تمام‌عیار ویرایش اصناف (`AdminCategoryEditModal`) به همراه ۸ تم رنگی.
- **ممیزی خودکار، پاک‌سازی دارایی‌ها و هم‌ترازی وردپرس (Phases 57–59)**:
  - افزودن اسکریپت `scripts/site-audit.mjs` و دستورات `npm run audit` و `npm run verify` (ممیزی امنیتی/سئو/باندل/ضد-مونولیت + `tsc` + ۱۱۲ تست واحد + بیلد صفر-هشدار).
  - همگام‌سازی و پاک‌سازی امن کلیدهای بصری `SiteConfig` و `shortName` اصناف در `wpRepository.ts`، `class-kk-wp-sync.php` و `class-kk-rest-api.php`.
  - حذف فایل‌های پیوست بلااستفاده `public/assets/aistudio/` (کاهش بیش از ۹ مگابایتی خروجی `dist/`), حذف کامپوننت متروک `HowItWorksScenes.tsx` و پاک‌سازی کلاس‌های CSS منسوخ.

## [1.1.1] - 2026-12-22
### امنیت، اسکیل‌ها و کنترل کیفیت
- **سخت‌سازی امنیتی WordPress (`wordpress-plugin/keykhalie-core/`)**:
  - اجبار `paymentVerified = false` در ثبت نوبت سمت کلاینت (`handle_create_appointment`) و رد `serviceId` نامعتبر به‌جای بازگشت به قیمت ارسالی کلاینت (`class-kk-booking-engine.php`).
  - افزودن `KK_Security::get_client_ip` (پذیرش `X-KK-Client-IP` فقط با `X-KK-Internal-Secret`) و `check_rate_limit` روی ورود، ثبت‌نام، ثبت نوبت و پیام‌های تماس با ما.
- **سخت‌سازی Next.js BFF (`deploy/nextjs-blueprint/`)**:
  - ایجاد `lib/requestSecurity.ts` با کنترل سخت‌گیرانه CSRF (`Origin` / `Referer` / `Sec-Fetch-Site`)، Rate Limiting در `/api/auth/{login,register}` و ارسال IP واقعی کاربر به وردپرس.
  - افزودن لیست سفید پارامترهای کوئری (`ALLOWED_QUERY_PARAMS`) و سقف ۴ مگابایت درخواست در پراکسی `/api/kk/[...path]/route.ts`.
- **Nginx و فرانت‌اند**:
  - افزودن `Content-Security-Policy`، `Permissions-Policy`، `HSTS preload` و `server_tokens off` در `deploy/nginx/keykhalie.conf`.
  - محدودسازی کامل دکمه و تابع شبیه‌ساز ورود با گوگل به حالت `isPreviewSandbox` در `src/components/AuthModal.tsx`.
- **اسکیل‌های جدید پروژه (`.antigravity/skills/`)**:
  - افزودن `iranian-payment-sms-gateway`، `nextjs-full-migration`، `e2e-booking-qa` و اسکیل‌های رسمی `coderabbit-{review,secure,autofix}` (مجموعاً ۲۶ اسکیل در `find-skill`).
  - افزودن تست امنیتی شماره ۲۷ در `tests/core.test.ts` (۲۷/۲۷ پاس).

## [1.1.0] - 2026-12-21
### افزوده و به‌روزرسانی‌شده (هماهنگ‌سازی کامل معماری قطعی KeyKhalie)
- **موتور رزرو منبع‌محور (Resource-Based Booking Engine)**:
  - افزودن مدل `BookingResource`, `TenantMembership`, `MediaAsset` و فیلدهای `breakStart`/`breakEnd`, `bufferMinutes`, `holidayDates`, `tenantIds` در `src/types/contracts.ts`.
  - پیاده‌سازی محاسبه ظرفیت همزمان per-resource و تداخل بافر/استراحت/تعطیلات در `src/lib/booking.ts` و پنل‌های مشتری/مدیر/پروفایل (`TenantProfileView`, `CustomerPanelView`, `ManagerPanelView`).
  - افزودن تغییر زمان نوبت (Reschedule) در پنل مشتری و مدیر کسب‌وکار.
- **لایه ارتباط API-First و رسانه**:
  - ایجاد `src/lib/apiClient.ts` با سوئیچ خودکار بین `wordpress-bff` و `preview-sandbox`.
  - ایجاد `src/lib/mediaStorage.ts` برای آپلود چندبخشی (`multipart/form-data`) به `/media/upload` در تولید و WebP فشرده در پیش‌نمایش.
  - افزودن `src/components/ErrorBoundary.tsx` و پاک‌سازی ارجاعات غیرضروری به ابزارهای محیط پیش‌نمایش از فایل‌های تنظیمات و کامپوننت‌ها.
- **توسعه افزونه WordPress (`wordpress-plugin/keykhalie-core/` v1.1.0)**:
  - افزودن `class-kk-migrations.php` (جداول `kk_resources`, `kk_bookings`, `kk_tenant_memberships`, `kk_audit_logs`).
  - افزودن `class-kk-auth.php` (نقش‌های `kk_customer`/`kk_manager` و مسیرهای `/auth/login`, `/auth/register`, `/auth/me`, `/auth/logout`).
  - افزودن `class-kk-booking-engine.php` (رزرو تراکنشی `START TRANSACTION` + `SELECT ... FOR UPDATE`).
  - هم‌ترازی ۱۰۰٪ کاتالوگ ۱۰ کلیدی ویژگی‌ها و شناسه‌های پلن (`free`, `pro`, `growth`) بین `class-kk-wp-sync.php` و `src/data/seed.ts`.
  - توسعه اندپوینت‌های `class-kk-rest-api.php` برای منابع، خدمات، گالری، آپلود رسانه، جابجایی نوبت، نظرات، لیست انتظار و پاسخ تیکت.
- **تکمیل Next.js Blueprint و عملیات سرور (`deploy/`)**:
  - ایجاد `lib/session.ts` و مسیرهای `/api/auth/{login,register,logout,me}/route.ts`.
  - ارتقای `/api/kk/[...path]/route.ts` برای CSRF Origin Check، فوروارد هدرها در GET و پشتیبانی `multipart/form-data`.
  - افزودن صفحات SSR نمونه (`app/layout.tsx`, `app/page.tsx`, `app/business/[slug]/page.tsx`) و اسکریپت `deploy/scripts/backup-restore.sh`.
- **مستندات مخزن**: تدوین `README.md`, `ARCHITECTURE.md`, `ARCHITECTURE_DECISIONS.md`, `DATABASE.md`, `API.md`, `DEPLOYMENT.md`, `PROJECT_STATUS.md`, `CHANGELOG.md`.
