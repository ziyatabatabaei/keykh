# کی خالیه (KeyKhalie) — سامانه رزرو آنلاین نوبت و مدیریت صف

**کی خالیه** یک پلتفرم چندکسب‌وکاری (Multi-Tenant SaaS) برای رزرو آنلاین نوبت، مدیریت ظرفیت و زمان‌بندی خدمات است.

## پشته فناوری مصوب و ساختار فعلی مخزن

معماری قطعی تولید این پروژه بر پایه ساختار زیر طراحی و پیاده‌سازی شده است:

| لایه | فناوری مصوب تولید | وضعیت در این مخزن |
|---|---|---|
| **Frontend UI** | React 19 + TypeScript + Tailwind CSS + Next.js App Router | رابط کاربری کامل و زنده روی Vite (پورت ۳۰۰۰) + کدهای مرجع Next.js BFF & SSR در `deploy/nextjs-blueprint/` |
| **Backend & CMS** | WordPress + PHP + افزونه اختصاصی `keykhalie-core` | پیاده‌سازی کامل در `wordpress-plugin/keykhalie-core/` (نیازمند سرور PHP/MySQL برای اجرا) |
| **Database** | MySQL (جداول `kk_*` + WordPress Post/Options) | اسکیما و مایگریشن کامل در `class-kk-migrations.php` + مپر `wpRepository.ts`؛ در محیط Preview مرورگر از `localStorage` استفاده می‌شود |
| **Runtime & Infra** | Node.js + Nginx (Wildcard `*.keykhalie.ir`) + PM2 | پیکربندی و اسکریپت‌های استقرار، پشتیبان‌گیری و بازیابی در `deploy/` |

> **شفافیت وضعیت اجرا:** محیط پیش‌نمایش فعلی کانتینر (AI Studio / Vite Dev Server) فاقد PHP و MySQL است؛ بنابراین لایه ارتباطی فرانت‌اند (`src/lib/apiClient.ts`) در نبود سرور WordPress به‌صورت خودکار در حالت `preview-sandbox` اجرا می‌شود و با تنظیم `VITE_USE_NEXT_BFF=true` یا `VITE_WP_BASE_URL` به حالت `wordpress-bff` متصل می‌گردد.

## اجرای محلی (پیش‌نمایش فرانت‌اند)

```bash
npm install
npm run dev       # اجرای Vite در http://localhost:3000
npm test          # اجرای تست‌های واحد Node
npm run lint      # بررسی تایپ‌های TypeScript (tsc --noEmit)
npm run build     # ساخت خروجی پروداکشن Vite
```

## نقشه مستندات فنی

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — نمودار معماری، تفکیک لایه‌ها و مسیرهای تولید در مقابل پیش‌نمایش
- [`ARCHITECTURE_DECISIONS.md`](./ARCHITECTURE_DECISIONS.md) — ثبت تصمیمات قطعی معماری و دلایل عدم تغییر پشته
- [`DATABASE.md`](./DATABASE.md) — مدل داده تایپ‌اسکریپت و جداول MySQL (`kk_resources`, `kk_bookings`, `kk_tenant_memberships`, `kk_audit_logs`)
- [`API.md`](./API.md) — مستندات کامل REST API افزونه `kk/v1` و لایه Next.js BFF (`/api/auth/*` و `/api/kk/*`)
- [`DEPLOYMENT.md`](./DEPLOYMENT.md) — راهنمای استقرار روی Ubuntu VPS، تنظیم Nginx، SSL، PM2 و پشتیبان‌گیری
- [`PROJECT_STATUS.md`](./PROJECT_STATUS.md) — گزارش صادقانه از بخش‌های آماده، کدهای سمت سرور و وضعیت فعلی
- [`CHANGELOG.md`](./CHANGELOG.md) — تاریخچه تغییرات نسخه ۱.۱.۰
