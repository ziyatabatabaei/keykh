# تنظیمات، قوانین و اسکیل‌های پروژه کی خالیه (Antigravity Ready)

این پوشه شامل فایل‌های راهنما، تحویل جلسه (`HANDOFF.md`) و **۳۰ مهارت تخصصی** برای توسعه ساختارمند کی خالیه در مسیر **Vite (فعلی) ← Node.js + Next.js + WordPress (هدف نهایی)** است.

## قوانین دائمی پروژه
- `AGENTS.md` (در ریشه) — منبع واحد حقیقت (۸ قانون اصلی و گردش‌کار)
- `RULES.md` — ارجاع‌دهنده سریع به `AGENTS.md`

## شاخص مهارت‌ها (`skills/`) — انتخاب هدفمند از طریق `find-skill`

### مدیریت کار و تحویل
- `find-skill` — جدول تصمیم و مسیریاب انتخاب حداکثر ۲–۳ مهارت مرتبط در هر تسک
- `handoff` — خلاصه‌سازی فشرده وضعیت برای تحویل بین جلسات
- `graph` — نقشه وابستگی ماژول‌ها، قراردادها و کنترل دسترسی
- `git` — قوانین شاخه‌بندی، کامیت، بررسی نبود کلید حساس و تگ انتشار
- `coderabbit-review` / `coderabbit-autofix` — *[ابزار خارجی CLI / PR گیت‌هاب]* بررسی و اعمال اصلاحات CodeRabbit

### UI / UX، اصالت، رنگ و فارسی‌سازی
- `ui-ux-pro-max` — معماری جریان کاربری جدید (فقط برای طراحی جریان‌های تازه؛ بدون تکرار توکن و کپی‌رایتینگ)
- `frontend-design` — ترکیب‌بندی بصری، سلسله‌مراتب باکس (`.kk-surface`)، تایپوگرافی `Vazirmatn` و قاب عکس
- `tailwind-design-system` — توکن‌های رنگی، Tailwind v4، تم روشن/تیره و رنگ اصناف
- `anti-slop-ui` — اصالت طراحی غیرکلیشه‌ای و متون طبیعی فارسی بدون اصطلاحات فنی
- `rtl-persian-webapp` — قواعد RTL، عدد/تاریخ شمسی، ایزوله‌سازی BiDi و لمس موبایل/PWA
- `web-design-guidelines` — چک‌لیست کنترل کیفیت **پیش از تحویل** (WCAG، سرریز موبایل، استفاده مجدد)

### موشن، سه بعدی و تعامل صوتی
- `gsap-motion` — تایم‌لاین‌های پیچیده و ScrollTrigger با رعایت کامل Cleanup و منع `ResizeObserver` روی `document.body`
- `motion-react` — انیمیشن‌های وضعیت‌محور React (`motion/react` + `LazyMotion` + `AnimatePresence`) بدون هم‌پوشانی با GSAP
- `micro-interactions-design` — زمان‌بندی ریزتعامل‌ها، فیدبک لمسی و موتور صوتی اختیاری Web Audio UI SFX
- `webgl-threejs-motion` — استانداردهای صحنه‌های Three.js، مدیریت VRAM، `webglcontextlost` و تصویر جایگزین در موبایل ضعیف
- `motion-accessibility-performance` — الزام `prefers-reduced-motion`، انیمیشن فقط روی `transform`/`opacity` و منع reflow

### امنیت، تست، سئو و سرعت
- `owasp-web-security` — OWASP Top 10، اعتبارسنجی ورودی، جلوگیری از XSS/IDOR و کنترل دسترسی (RBAC)
- `cryptographic-failures` — هش PBKDF2/Argon2id، کوکی `HttpOnly` و تولید توکن CSPRNG
- `coderabbit-secure` — *[ابزار خارجی MCP]* بررسی آسیب‌پذیری‌های اسکن عمیق CodeRabbit
- `qa-testing-suite` — تست واحد رفتاری، Typecheck و بیلد
- `e2e-booking-qa` — کنترل کیفیت سفر کاربر در مرورگر (رزرو، جابجایی ساعت، پنل‌ها، موبایل RTL)
- `seo` — سئو فنی، ساختار تیتر `H1→H2→H3`، متن `alt`، `robots/sitemap` و `JSON-LD`
- `core-web-vitals-performance` — بهینه‌سازی `LCP`، `INP`، `CLS`، بارگذاری تنبل و کاهش حجم باندل

### مهندسی فرانت‌اند، Next.js/Node.js و بک‌اند وردپرس
- `frontend-ui-engineering` — ماژولارکردن کامپوننت‌ها، تایپ‌ها (`contracts.ts`) و تفکیک از محیط آزمایشی (`preview-sandbox`)
- `react-next-best-practices` — قواعد SSR-Safe برای جداسازی `window`/`localStorage` و هوک‌های کارآمد
- `nextjs-full-migration` — راهنمای تبدیل به App Router، BFF و ساب‌دامین در `deploy/nextjs-blueprint/`
- `headless-wordpress-api` — قراردادهای `kk/v1` بین کلاینت، BFF و افزونه وردپرس
- `iranian-payment-sms-gateway` — قواعد تایید سروری درگاه پرداخت ایرانی و OTP پیامکی
- `vps-deploy-and-sync` — استقرار روی سرور VPS اوبونتو با Nginx، SSL، WordPress و Node.js/Next.js + PM2
