# طراحی دیتابیس و مدل داده کی خالیه (`DATABASE.md`)

## ۱. جداول اختصاصی MySQL در افزونه وردپرس (`wordpress-plugin/keykhalie-core/includes/class-kk-migrations.php`)

نسخه اسکیما: `1.1.0` (`kk_db_version`)

### الف) `{$wpdb->prefix}kk_resources`
نگهداری منابع قابل رزرو (متخصص، اتاق، سیستم، میز، جایگاه سرویس):
- `id` (`BIGINT UNSIGNED PK`)
- `public_id` (`VARCHAR(64) UNIQUE`) — شناسه یکتای سازگار با API (`res-...`)
- `tenant_id` (`VARCHAR(64) INDEX`)
- `name` (`VARCHAR(191)`)
- `kind` (`VARCHAR(32)`: `staff | room | system | table | bay`)
- `capacity` (`INT UNSIGNED DEFAULT 1`)
- `specialty` (`VARCHAR(191) NULL`)
- `service_ids_json` (`LONGTEXT NULL`)
- `is_active` (`TINYINT(1) DEFAULT 1`)

### ب) `{$wpdb->prefix}kk_bookings`
ثبت رزروهای قطعی با پشتیبانی از تراکنش و قفل همزمانی:
- `id` (`BIGINT UNSIGNED PK`)
- `public_id` (`VARCHAR(64) UNIQUE`), `tracking_code` (`VARCHAR(32) UNIQUE`)
- `tenant_id` (`VARCHAR(64) INDEX`), `service_id` (`VARCHAR(64)`), `resource_id` (`VARCHAR(64) INDEX`)
- `customer_user_id` (`BIGINT UNSIGNED INDEX`), `booking_date` (`CHAR(10) INDEX`)
- `start_minute` (`SMALLINT UNSIGNED`), `end_minute` (`SMALLINT UNSIGNED`)
- `start_time` (`CHAR(5)`), `end_time` (`CHAR(5)`), `duration_minutes` (`SMALLINT UNSIGNED`)
- `price` (`BIGINT UNSIGNED`), `status` (`VARCHAR(32) INDEX`), `payment_status` (`VARCHAR(32)`)
- اندیس مرکب (`tenant_id, booking_date, resource_id, status`) برای سرعت جستجوی اسلات.

### ج) `{$wpdb->prefix}kk_tenant_memberships`
مدیریت عضویت چندکاربره و دسترسی هر کاربر به کسب‌وکارها:
- `id` (`BIGINT UNSIGNED PK`), `tenant_id` (`VARCHAR(64)`), `user_id` (`BIGINT UNSIGNED`), `role` (`owner | manager | staff`)
- اندیس یکتا `(tenant_id, user_id)`

### د) `{$wpdb->prefix}kk_audit_logs`
ثبت وقایع حساس (تغییر پلن، جابجایی/تغییر وضعیت نوبت، مدیریت منابع، عملیات ادمین):
- `actor_user_id`, `actor_role`, `tenant_id`, `action`, `target_type`, `target_id`, `metadata_json`, `created_at`

## ۲. موجودیت‌های WordPress CPT و Options
- CPTها: `kk_tenant`, `kk_service`, `kk_resource`, `kk_booking`, `kk_gallery`, `kk_ticket`, `kk_review`, `kk_waitlist`, `kk_contact`
- کلیدهای Options: `kk_site_config` (شامل محتوای عمومی، سئو، منوها، `roadmap` و تنظیمات بصری `featureTabs`, `bookingBoard`, `heroScenarios`, `mediaSlots`)، `kk_plans`, `kk_categories` (شامل `shortName`, `themePreset`, واژگان و تصاویر ویترین اصناف)، `kk_feature_catalog`, `kk_nav_menu`

## ۳. همگام‌سازی مدل در فرانت‌اند (`src/types/contracts.ts`)
قرارداد `KeyKhalieDatabase` شامل `users`, `memberships`, `tenants`, `resources`, `categories`, `plans`, `featureCatalog`, `services`, `gallery`, `galleryAlbums`, `appointments`, `reviews`, `waitlist`, `notifications`, `tickets`, `contactMessages`, `mediaAssets`, `navMenu`, `siteConfig` است. ساختار پیش‌فرض (`src/data/defaults.ts`) و ذخیره‌سازی سبک (`src/lib/storage.ts`) از داده‌های حجیم نمونه (`src/data/seed.ts`) جدا شده‌اند و نسخه آزمایشی فعلی (Vite `preview-sandbox`) تا زمان اتصال به سرور واقعی از کلید `keykhalie_mvp_db_v1` در `localStorage` استفاده می‌کند.

> **یادداشت انطباق نسخه `1.1.0` (`class-kk-migrations.php`):** جداول SQL ایجادشده در نسخه فعلی افزونه دقیقاً شامل `kk_resources`، `kk_bookings`، `kk_tenant_memberships` و `kk_audit_logs` هستند (مابقی موجودیت‌ها فعلاً در CPT/PostMeta/Options نگهداری می‌شوند و تفکیک کامل آن‌ها به جداول SQL اختصاصی در فاز توسعه بک‌اند انجام خواهد شد).

