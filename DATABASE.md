# طراحی دیتابیس و مدل داده کی خالیه (`DATABASE.md`)

## ۱. جداول اختصاصی MySQL در افزونه وردپرس (`wordpress-plugin/keykhalie-core/includes/class-kk-migrations.php`)

نسخه اسکیما: `1.2.0` (`kk_db_version`)

### الف) `{$wpdb->prefix}kk_resources`
نگهداری منابع قابل رزرو (متخصص، اتاق، سیستم، میز، جایگاه سرویس):
- `id` (`BIGINT UNSIGNED PK`)
- `tenant_id` (`VARCHAR(64) INDEX`)
- `name` (`VARCHAR(191)`)
- `kind` (`VARCHAR(32)`: `staff | room | system | table | bay`)
- `capacity` (`INT NOT NULL DEFAULT 1`)
- `specialty` (`VARCHAR(191) NULL`)
- `is_active` (`TINYINT(1) DEFAULT 1`)
- `created_at` (`DATETIME NOT NULL`)
- اندیس مرکب: `KEY idx_tenant_active (tenant_id, is_active)`

### ب) `{$wpdb->prefix}kk_bookings`
ثبت رزروهای قطعی با پشتیبانی از تراکنش و قفل همزمانی:
- `id` (`BIGINT UNSIGNED PK`), `post_id` (`BIGINT UNSIGNED DEFAULT 0`)
- `tracking_code` (`VARCHAR(32) UNIQUE`)
- `tenant_id`, `service_id`, `service_name`, `resource_id`, `resource_name`
- `customer_id`, `customer_name`, `customer_phone`
- `booking_date` (`CHAR(10)`), `start_time` (`CHAR(5)`), `end_time` (`CHAR(5)`), `duration_minutes`
- `price` (`BIGINT`), `status` (`VARCHAR(32)`), `payment_status` (`VARCHAR(32)`), `note`
- اندیس مرکب: `idx_tenant_date_status (tenant_id, booking_date, status)`، `idx_resource_date (resource_id, booking_date)`، `idx_customer (customer_id)`

### ج) `{$wpdb->prefix}kk_tenant_memberships` (ارتقایافته در نسخه `1.2.0`)
مدیریت عضویت چندکاربره، چندشعبه‌ای و مجوزهای ریزدانه هر کاربر:
- `id` (`BIGINT UNSIGNED PK`)
- `tenant_id` (`VARCHAR(64)`)
- `user_id` (`VARCHAR(64)`) — قالب `wp-{id}` برای کاربران وردپرس
- `role` (`VARCHAR(32)`: `owner | manager | staff`)
- `role_id` (`VARCHAR(64) NULL`) — شناسه نقش برند یا پلتفرم
- `permissions_json` (`LONGTEXT NULL`) — لیست مجوزهای ریزدانه (مثل `tab:appointments`, `action:manage_appointments`)
- `branch_label` (`VARCHAR(120) NULL`)
- `created_at` (`DATETIME NOT NULL`)
- اندیس یکتا: `UNIQUE KEY uniq_tenant_user (tenant_id, user_id)` و `KEY idx_user (user_id)`

### د) `{$wpdb->prefix}kk_audit_logs`
ثبت وقایع حساس بدون ذخیره PII (تغییر پلن، جابجایی/تغییر وضعیت نوبت، مدیریت شعب، عملیات ادمین):
- `id`, `actor_user_id`, `actor_role`, `action`, `target_type`, `target_id`, `summary`, `created_at`
- اندیس‌ها: `idx_target (target_type, target_id)`، `idx_actor (actor_user_id)`

## ۲. موجودیت‌های WordPress CPT، PostMeta و Options
- **CPTها**: `kk_tenant`, `kk_service`, `kk_gallery`, `kk_review`, `kk_ticket`, `kk_contact` و سایر موجودیت‌های مرتبط
- **PostMeta کلیدی کسب‌وکار (`kk_tenant`)**: `_kk_business_structure` (`single` / `multi_branch`), `_kk_parent_tenant_id`, `_kk_branch_label`, `_kk_branch_link_status`, `_kk_is_primary_branch`, `_kk_branch_invite_code`, `_kk_is_verified_by_admin`, `_kk_role_definitions`, `_kk_custom_domain`, `_kk_custom_domain_status`, `_kk_lat`, `_kk_lng`, `_kk_custom_channels`, `_kk_profile_section_order`
- **PostMeta کلیدی خدمت (`kk_service`)**: `_kk_intake_fields`, `_kk_deposit_percent`, `_kk_free_cancel_hours`, `_kk_no_show_penalty_percent`
- **Options عمومی**: `kk_site_config`, `kk_plans`, `kk_categories`, `kk_feature_catalog` (۹۶ قابلیت در ۷ گروه), `kk_nav_menu`, `kk_article_comments`, `kk_resource_seating_meta`
- **Options خصوصی رشد (فقط از اندپوینت‌های احرازهویت‌شده `class-kk-growth-api.php`)**:
  - `kk_wallets_{scope_id}` (کیف پول مشتری با scope برند مادر در شعب تاییدشده)
  - `kk_service_passports_{scope_id}` (پاسپورت خدمات با scope برند مادر)
  - `kk_sms_credits_{tenant_id}` (موجودی اعتبار پیامک)
  - `kk_walkin_queue_{tenant_id}` (صف حضوری زنده؛ خروجی `/walk-in-queue/public` فقط شماره و نام کوچک را نمایش می‌دهد)
  - `kk_waitlist_{tenant_id}`، `kk_delay_events_{tenant_id}`، `kk_checkins_{tenant_id}`
  - `kk_nfc_stand_{tenant_id}` (تنظیمات عمومی استند NFC، قابل بازگرداندن در `tenantGrowth` داخل `/bootstrap`)

## ۳. همگام‌سازی مدل در فرانت‌اند (`src/types/contracts.ts`)
قرارداد `KeyKhalieDatabase` شامل `users`, `memberships`, `tenants`, `resources`, `categories`, `plans`, `featureCatalog`, `services`, `gallery`, `galleryAlbums`, `appointments`, `reviews`, `articleComments`, `waitlist`, `notifications`, `tickets`, `customerCrm`, `discountCodes`, `servicePackages`, `giftCards`, `tenantGrowth`, `customerWallets`, `walletTransactions`, `servicePassports`, `onWaySignals`, `walkInQueue`, `auditLogs`, `contactMessages`, `mediaAssets`, `navMenu`, `siteConfig` است. `src/lib/wpRepository.ts` داده‌های عمومی و رشد را hydrate می‌کند؛ در محیط پیش‌نمایش فعلی (Vite `preview-sandbox`) ذخیره‌سازی موقت در `localStorage` (`keykhalie_mvp_db_v1`) انجام می‌شود و فایل‌های PHP افزونه صرفاً به‌صورت ایستا بررسی می‌شوند.
