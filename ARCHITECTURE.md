# معماری سامانه کی خالیه (Architecture Overview)

## ۱. نمای کلی معماری تولید (Production Topology)

```
کابر نهایی / مدیر کسب‌وکار
   ├── keykhalie.ir
   └── {slug}.keykhalie.ir (Wildcard Subdomain)
         │
         ▼ (HTTPS :443)
       Nginx Reverse Proxy (`deploy/nginx/keykhalie.conf`)
         ├── keykhalie.ir & *.keykhalie.ir ──► Next.js + Node.js (`127.0.0.1:3000`, PM2 Cluster)
         │       ├── SSR Pages (`app/page.tsx`, `app/business/[slug]/page.tsx`)
         │       ├── Auth BFF (`app/api/auth/{login,register,logout,me}/route.ts`)
         │       └── API Proxy (`app/api/kk/[...path]/route.ts`) ──[X-KK-Internal-Secret]──┐
         │                                                                                │
         └── kk.keykhalie.ir ────────────────► WordPress + PHP-FPM (`keykhalie-core`) ◄──┘
                                                     │
                                                     ▼
                                               MySQL / MariaDB
                                    (wp_posts + kk_resources + kk_bookings +
                                     kk_tenant_memberships + kk_audit_logs)
```

## ۲. جداسازی لایه‌ها (Separation of Concerns)

1. **لایه رابط کاربری (`src/pages/`, `src/components/`)**
   - فقط مسئول نمایش، فرم‌ها و مدیریت state رابط است و هیچ منطق رزرو یا دسترسی مستقیمی در کامپوننت‌ها نوشته نمی‌شود.
2. **لایه قوانین و موتور رزرو (`src/lib/`)**
   - `booking.ts`: محاسبه اسلات‌های زمانی، ظرفیت منابع (`BookingResource`)، زمان‌های استراحت (`breakStart`/`breakEnd`)، بافر بین نوبت‌ها (`bufferMinutes`) و روزهای تعطیل اختصاصی (`holidayDates`).
   - `access.ts`: کنترل ویژگی‌های پلن، `featureOverrides`، `limitOverrides` و کلید سراسری `globallyEnabled`.
   - `routing.ts`: مسیریابی ساب‌دامین (`resolveTenantSlugFromHostname`) و لینک‌های سئو (`/business/:slug`, `/businesses/:cat`, `/page/:slug`).
3. **لایه ارتباط و انبارش (`src/lib/apiClient.ts`, `src/lib/mediaStorage.ts`, `src/lib/wpRepository.ts`, `src/lib/repository.ts`)**
   - `apiClient.ts` به عنوان پل یکپارچه بین رابط کاربری و BFF/WordPress عمل می‌کند.
   - در نبود سرور WordPress (حالت `preview-sandbox`)، `repository.ts` به صورت کنترل‌شده داده‌ها را روی `localStorage` نگه می‌دارد تا کل سیستم قابل پیش‌نمایش و تست باشد.
   - `mediaStorage.ts` در حالت تولید تصویر را به `/api/kk/media/upload` (کتابخانه رسانه WordPress) می‌فرستد و در پیش‌نمایش محلی آن را به WebP فشرده تبدیل می‌کند.
4. **بک‌اند وردپرس (`wordpress-plugin/keykhalie-core/`)**
   - `class-kk-migrations.php`: ایجاد و ارتقای جداول MySQL نسخه `1.1.0`.
   - `class-kk-auth.php`: نقش‌های `kk_customer` و `kk_manager`، ورود/ثبت‌نام و ساخت خودکار کسب‌وکار + عضویت مالک + منبع پیش‌فرض.
   - `class-kk-booking-engine.php`: رزرو تراکنشی با قفل سطر (`START TRANSACTION` و `SELECT ... FOR UPDATE`) برای جلوگیری از تداخل همزمان (Double Booking).
   - `class-kk-rest-api.php`: پیاده‌سازی کامل اندپوینت‌های `kk/v1/*`.
   - `class-kk-security.php`: احراز هویت امضای سرویس، کنترل مالکیت بر اساس `kk_tenant_memberships` و ثبت لاگ ممیزی (`kk_audit_logs`).
