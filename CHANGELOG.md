# تاریخچه تغییرات (`CHANGELOG.md`)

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
