# راهنمای استقرار روی سرور Ubuntu VPS (`DEPLOYMENT.md`)

## ۱. پیش‌نیازهای سرور و DNS
- سرور **Ubuntu 22.04 / 24.04** با دسترسی `root` یا `sudo`
- رکوردهای DNS دامنه `keykhalie.ir`:
  - `A`: `@` ──► IP سرور
  - `A`: `*` ──► IP سرور (برای ساب‌دامین‌های اختصاصی کسب‌وکارها مثل `barber.keykhalie.ir`)
  - `A`: `kk` ──► IP سرور (برای پیشخوان و API وردپرس: `kk.keykhalie.ir`)

## ۲. راه‌اندازی اولیه سرور
```bash
git clone <YOUR_GITHUB_REPO_URL> /var/www/keykhalie-web
cd /var/www/keykhalie-web
bash deploy/scripts/server-bootstrap.sh
```
این اسکریپت پکیج‌های `Nginx`, `MariaDB`, `PHP 8.2-FPM`, `Node.js 22 LTS`, `PM2`, `WP-CLI` و `Certbot` را نصب کرده، هسته WordPress را در `/var/www/kk.keykhalie.ir` دریافت و افزونه `keykhalie-core` را کپی می‌کند.

## ۳. پیکربندی دیتابیس، کلیدهای امنیتی و WordPress
1. در MariaDB دیتابیس `keykhalie_wp` و کاربر اختصاصی بسازید.
2. در `/var/www/kk.keykhalie.ir/wp-config.php` مقدار `KK_INTERNAL_API_SECRET` و `KK_FRONTEND_URL` را تنظیم کنید.
3. افزونه را فعال کنید تا جداول `kk_resources`, `kk_bookings`, `kk_tenant_memberships`, `kk_audit_logs` توسط `KK_Migrations::migrate()` ساخته شوند:
   ```bash
   wp plugin activate keykhalie-core --path=/var/www/kk.keykhalie.ir --allow-root
   wp rewrite flush --hard --path=/var/www/kk.keykhalie.ir --allow-root
   ```
4. فایل `.env.local` را بر اساس `.env.example` در `/var/www/keykhalie-web/.env.local` با کلیدهای تصادفی (`openssl rand -hex 32`) تنظیم کنید (`WP_BASE_URL`, `KK_INTERNAL_API_SECRET`, `AUTH_COOKIE_SECRET`, `NEXT_PUBLIC_SITE_URL`). در حالت PM2 cluster مقدار ثابت `AUTH_COOKIE_SECRET` (حداقل ۲۴ کاراکتر) الزامی است.

## ۴. Nginx، گواهی SSL Wildcard و PM2
1. کپی فایل `deploy/nginx/keykhalie.conf` در `/etc/nginx/sites-available/keykhalie.conf` و فعال‌سازی آن.
2. صدور گواهی SSL برای دامنه اصلی و `*` (از طریق Certbot DNS-01) و `kk.keykhalie.ir`.
3. ابتدا پروژه را به پوسته Next.js (بر اساس `deploy/nextjs-blueprint/`) منتقل و پکیج `next` را نصب کنید تا خروجی `.next` ساخته شود، سپس `npm run build` و راه‌اندازی با PM2 را اجرا نمایید:
   ```bash
   pm2 start /var/www/keykhalie-web/deploy/pm2/ecosystem.config.cjs
   pm2 save
   ```

## ۵. به‌روزرسانی و پشتیبان‌گیری مداوم
- **انتشار تغییرات جدید:** `bash deploy/scripts/deploy-update.sh` (تست‌ها، lint، build، همگام‌سازی پلاگین، `pm2 reload` و بررسی سلامت).
- **پشتیبان‌گیری روزانه:**
  ```bash
  bash deploy/scripts/backup-restore.sh backup
  ```
- **بازیابی:**
  ```bash
  bash deploy/scripts/backup-restore.sh restore /var/backups/keykhalie/<timestamp>
  ```
