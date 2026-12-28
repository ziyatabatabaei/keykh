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
| `/api/auth/register` | `POST` | ثبت‌نام مشتری یا مدیر + ساخت خودکار کسب‌وکار و عضویت مالک |
| `/api/auth/logout` | `POST` | پاک‌سازی کوکی `kk_session` |
| `/api/auth/me` | `GET` | دریافت پروفایل کاربر لاگین‌شده از WordPress |

### پراکسی API وردپرس
- `/api/kk/{endpoint}`: پروکسی امن روی اندپوینت‌های مجاز `kk/v1/*`، پشتیبانی از JSON و `multipart/form-data` (برای آپلود رسانه)، اعتبارسنجی Origin در درخواست‌های تغییر وضعیت (ضد CSRF).

---

## ۲. اندپوینت‌های WordPress REST (`wp-json/kk/v1/*`)

| مسیر | متدها | سطح دسترسی | کاربرد |
|---|---|---|---|
| `/health` | `GET` | عمومی | بررسی سلامت و نسخه افزونه (`1.1.0`) |
| `/bootstrap` | `GET` | عمومی | بارگذاری ساختار سایت، پلن‌ها، اصناف، کاتالوگ ویژگی، منوها، کسب‌وکارها، خدمات و منابع |
| `/site-config` | `PATCH` | ادمین کل | به‌روزرسانی پیکربندی سایت، منوها، راهنمای قدم‌به‌قدم (`roadmap`) و فیلدهای بصری (`featureTabs`, `bookingBoard`, `heroScenarios`, `mediaSlots`) با پاک‌سازی آدرس‌های تصویر |
| `/categories` | `PUT`, `PATCH` | ادمین کل | همگام‌سازی و ویرایش کامل اصناف (`shortName`, `themePreset`, واژگان رزرو و تصاویر ویترین) |
| `/plans` | `PUT`, `PATCH` | ادمین کل | مدیریت پلن‌ها و سقف قابلیت‌ها/محدودیت‌ها |
| `/auth/login` | `POST` | سرویس داخلی (BFF) | تایید رمز (`wp_check_password`) و بازگشت مشخصات کاربر |
| `/auth/register` | `POST` | سرویس داخلی (BFF) | ثبت کاربر و در نقش `manager` ایجاد `kk_tenant` + `kk_tenant_memberships` + `kk_resources` پیش‌فرض |
| `/auth/me` | `GET` | احراز هویت‌شده | اطلاعات کاربر و لیست `tenantIds` |
| `/tenants` | `GET`, `POST` | عمومی / مدیر | دریافت کسب‌وکارها یا ایجاد کسب‌وکار جدید |
| `/tenants/{id}` | `PATCH` | مدیر مالک / ادمین | ویرایش پروفایل، ظاهر، ساعات کاری، زمان استراحت، `bufferMinutes` و `holidayDates` |
| `/services`, `/services/{id}` | `POST`, `PATCH`, `DELETE` | مدیر مالک / ادمین | مدیریت خدمات کسب‌وکار با بررسی سقف پلن |
| `/resources`, `/resources/{id}` | `GET`, `POST`, `PATCH`, `DELETE` | عمومی / مدیر مالک | مدیریت منابع رزرو و ظرفیت همزمان |
| `/gallery`, `/gallery/{id}` | `POST`, `DELETE` | مدیر مالک / ادمین | افزودن و حذف آیتم‌های گالری با بررسی سقف پلن |
| `/media/upload` | `POST` | احراز هویت‌شده | آپلود فایل تصویر (`PNG/JPG/WebP` حداکثر ۳MB) به WordPress Media Library |
| `/appointments` | `GET`, `POST` | احراز هویت‌شده | ثبت رزرو تراکنشی (`START TRANSACTION` + `FOR UPDATE`) یا مشاهده نوبت‌های خود/کسب‌وکار |
| `/appointments/{id}` | `PATCH` | مالک نوبت / مدیر / ادمین | تغییر وضعیت (`confirmed/completed/cancelled`) یا تغییر زمان (`reschedule`) با بررسی عدم تداخل |
| `/reviews` | `POST` | مشتری | ثبت امتیاز ۱ تا ۵ و نظر برای نوبت تکمیل‌شده |
| `/waitlist` | `POST` | مشتری | ثبت درخواست اطلاع‌رسانی در لیست انتظار |
| `/tickets`, `/tickets/{id}`, `/tickets/{id}/reply` | `GET`, `POST`, `PATCH` | مدیر مالک / ادمین | ارسال تیکت پشتیبانی، پاسخ و بستن تیکت |
| `/contact-messages`, `/contact-messages/{id}` | `GET`, `POST`, `PATCH` | عمومی (POST) / ادمین | پیام‌های فرم تماس با ما |

