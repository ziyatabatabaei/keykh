# مستندات API سامانه کی خالیه (`API.md`)

## ۱. لایه Next.js BFF (`deploy/nextjs-blueprint/app/api/`)

تمام درخواست‌های مرورگر به مسیرهای Next.js ارسال می‌شوند؛ Next.js نشست امضاشده (`kk_session` با HMAC-SHA256 و `HttpOnly`) را بررسی کرده و هدرهای زیر را به WordPress می‌فرستد:
- `X-KK-Internal-Secret`
- `X-KK-Actor-Id`
- `X-KK-Actor-Role`

### اندپوینت‌های احراز هویت Next.js
| مسیر | متد | شرح |
|---|---|---|
| `/api/auth/login` | `POST` | ارسال `phone`/`password` به WordPress و صدور کوکی `kk_session` |
| `/api/auth/register` | `POST` | ثبت‌نام مشتری یا مدیر + انتخاب ساختار تک‌شعبه‌ای/چندشعبه‌ای و اتصال اختیاری با `branchInviteCode` |
| `/api/auth/logout` | `POST` | پاک‌سازی کوکی `kk_session` |
| `/api/auth/me` | `GET` | دریافت پروفایل کاربر لاگین‌شده از WordPress |

### پراکسی API وردپرس
- `/api/kk/{endpoint}`: پروکسی امن روی اندپوینت‌های مجاز `kk/v1/*`، پشتیبانی از JSON و `multipart/form-data` (برای آپلود رسانه)، اعتبارسنجی Origin در درخواست‌های تغییر وضعیت (ضد CSRF).

---

## ۲. اندپوینت‌های WordPress REST (`wp-json/kk/v1/*`)

> تمام مسیرهای محافظت‌شده از `KK_Security::get_actor_context()` (پشتیبانی از نشست WordPress و هدرهای امضاشده Next.js BFF) و `KK_Security::get_actor_tenant_role()` (مالک مستقیم، `kk_tenant_memberships` و ارث‌بری مالک برند مادر روی شعب تاییدشده) استفاده می‌کنند.

### الف) هسته، محتوا، رزرو و مدیریت پلتفرم (`class-kk-rest-api.php`)
| مسیر | متدها | سطح دسترسی | کاربرد |
|---|---|---|---|
| `/health` | `GET` | عمومی | بررسی سلامت و نسخه افزونه (`1.2.0` / اسکیمای دیتابیس `1.2.0`) |
| `/bootstrap` | `GET` | عمومی | بارگذاری ساختار سایت، پلن‌ها (۹۶ ویژگی در ۷ گروه)، اصناف، کاتالوگ ویژگی، منوها، کسب‌وکارها، خدمات، منابع و خلاصه عمومی و بدون PII از `tenantGrowth` (صرفاً `nfcStand` و `branchLabel`) |
| `/site-config` | `PATCH` | ادمین کل | به‌روزرسانی پیکربندی سایت، منوها، راهنمای قدم‌به‌قدم (`roadmap`) و فیلدهای بصری |
| `/categories` | `PUT`, `PATCH` | ادمین کل | همگام‌سازی و ویرایش کامل اصناف |
| `/plans` | `PUT`, `PATCH` | ادمین کل | مدیریت پلن‌ها و سقف قابلیت‌ها/محدودیت‌ها |
| `/auth/login` | `POST` | سرویس داخلی (BFF) | تایید رمز (`wp_check_password`) و بازگشت مشخصات کاربر |
| `/auth/register` | `POST` | سرویس داخلی (BFF) | ثبت کاربر و در نقش `manager` ایجاد `kk_tenant` + `kk_tenant_memberships` + `kk_resources` پیش‌فرض |
| `/auth/me` | `GET` | احراز هویت‌شده | اطلاعات کاربر و لیست `tenantIds` |
| `/tenants` | `GET`, `POST` | عمومی / مدیر | دریافت کسب‌وکارها یا ایجاد کسب‌وکار جدید |
| `/tenants/{id}` | `PATCH` | مدیر مالک / ادمین | ویرایش پروفایل، ساعات کاری، زمان استراحت، `bufferMinutes`، `holidayDates` و درخواست `customDomain` (تغییر وضعیت `customDomainStatus = 'active'` فقط برای ادمین کل مجاز است) |
| `/services`, `/services/{id}` | `POST`, `PATCH`, `DELETE` | مدیر مالک / ادمین | مدیریت خدمات (شامل `intakeFields` پیش‌رزرو) با بررسی سقف پلن |
| `/resources`, `/resources/{id}` | `GET`, `POST`, `PATCH`, `DELETE` | عمومی / مدیر مالک | مدیریت منابع رزرو و ظرفیت همزمان |
| `/gallery`, `/gallery/{id}` | `POST`, `DELETE` | مدیر مالک / ادمین | افزودن و حذف آیتم‌های گالری با بررسی سقف پلن |
| `/media/upload` | `POST` | احراز هویت‌شده | آپلود فایل تصویر (`PNG/JPG/WebP` حداکثر ۳MB) به WordPress Media Library |
| `/appointments` | `GET`, `POST` | احراز هویت‌شده | ثبت رزرو تراکنشی (`START TRANSACTION` + `FOR UPDATE`) یا مشاهده نوبت‌ها |
| `/appointments/{id}` | `PATCH` | مالک نوبت / مدیر / ادمین | تغییر وضعیت یا جابجایی زمان با بررسی عدم تداخل |
| `/reviews` | `POST` | مشتری | ثبت امتیاز ۱ تا ۵ و نظر برای نوبت تکمیل‌شده |
| `/waitlist` | `POST` | مشتری | ثبت درخواست اطلاع‌رسانی در لیست انتظار |
| `/tickets`, `/tickets/{id}`, `/tickets/{id}/reply` | `GET`, `POST`, `PATCH` | مدیر مالک / ادمین | ارسال تیکت پشتیبانی، پاسخ و بستن تیکت |
| `/contact-messages`, `/contact-messages/{id}` | `GET`, `POST`, `PATCH` | عمومی (POST) / ادمین | پیام‌های فرم تماس با ما |

### ب) ساختار چندشعبه‌ای، اعضا و حاکمیت برند (`class-kk-branch-api.php`)
| مسیر | متدها | سطح دسترسی | کاربرد |
|---|---|---|---|
| `/tenants/{id}/branch-meta` | `PATCH` | مدیر مالک / ادمین | تغییر `businessStructure` (`single` / `multi_branch`) و نقش‌های برند |
| `/tenants/{id}/branches` | `POST` | مالک برند / ادمین | ایجاد شعبه جدید متصل به برند مادر با کلون گزینشی خدمات |
| `/tenants/{id}/invite-code` | `POST` | مالک برند / ادمین | تولید یا بازتولید کد دعوت اتصال شعبه |
| `/tenants/{id}/link-branch` | `POST` | مدیر / ادمین | ثبت درخواست اتصال کسب‌وکار موجود به برند مادر با کد دعوت |
| `/tenants/{id}/branch-link` | `PATCH` | مالک برند / ادمین | تایید، رد یا قطع اتصال شعبه |
| `/tenants/{id}/verify` | `PATCH` | ادمین کل | تغییر نشان تایید رسمی کسب‌وکار (`isVerifiedByAdmin`) |
| `/tenants/{id}/members` | `GET`, `POST` | مدیر / ادمین | لیست و افزودن/ویرایش عضو تیم با نقش و مجوزهای ریزدانه |
| `/tenants/{id}/members/{userId}` | `DELETE` | مالک / ادمین | حذف عضو از شعبه |
| `/tenants/{id}/sync-branches` | `POST` | مالک برند / ادمین | همگام‌سازی گزینشی خدمات/تنظیمات بین شعب برند |
| `/admin/tenants/{id}/branch-governance` | `POST` | ادمین کل | ابزار حاکمیت ادمین برای تغییر ساختار یا انتقال شعب |
| `/tenants/{id}/health` | `GET` | مدیر / ادمین | بررسی سلامت تنظیمات و پیوند شعب |
| `/admin/tenants/{id}/audit-logs` | `GET` | ادمین کل | دریافت لاگ ممیزی بدون PII برای کسب‌وکار/شعبه |

### ج) رشد، کیف پول، پیامک، پاسپورت خدمات و صف حضوری (`class-kk-growth-api.php`)
| مسیر | متدها | سطح دسترسی | کاربرد |
|---|---|---|---|
| `/tenants/{id}/growth-snapshot` | `GET` | مالک / مدیر / ادمین | دریافت snapshot خصوصی و scoped شامل `smsCredits`، `walkInQueue`، `servicePassports` (scope برند مادر) و `customerWallets` |
| `/tenants/{id}/wallet` | `GET` | خود مشتری / مدیر / ادمین | مشاهده کیف پول مشتری (مشتری فقط به کیف پول خودش دسترسی دارد) |
| `/tenants/{id}/wallet/adjust` | `POST` | مالک / مدیر / ادمین | شارژ یا کسر اعتباری کیف پول مشتری در scope برند |
| `/tenants/{id}/sms-credits/purchase` | `POST` | مالک / مدیر / ادمین | افزایش اعتبار بسته پیامک (فعلاً حالت `sandbox_preview`) |
| `/tenants/{id}/waitlist/auto-fill` | `GET` | مالک / مدیر / ادمین | دریافت مراجعان منتظر برای پر کردن اسلات آزاد |
| `/tenants/{id}/passport` | `PUT`, `PATCH`, `POST` | مالک / مدیر / ادمین | ثبت/به‌روزرسانی پاسپورت خدمات مشتری (تعیین `scopeTenantId` سمت سرور برای جلوگیری از بازنویسی بین‌مستاجری) |
| `/tenants/{id}/delay-cascade` | `POST` | مدیر / ادمین / `staff` با `action:manage_appointments` | ثبت تاخیر آبشاری در برنامه روز |
| `/tenants/{id}/appointments/{apptId}/check-in` | `POST` | مدیر / ادمین / `staff` با `action:manage_appointments` | ثبت چک‌این ورود و شروع خدمت (سنجش ضمانت بدون انتظار) |
| `/tenants/{id}/walk-in-queue` | `GET`, `POST` | مدیر / ادمین / `staff` با `action:manage_appointments` | خواندن و مدیریت صف حضوری زنده (`add` / `status`) |
| `/tenants/{id}/walk-in-queue/public` | `GET` | عمومی | نمایش خلاصه صف حضوری زنده (شماره، وضعیت `waiting/called` و فقط نام کوچک؛ بدون شماره تماس) |
