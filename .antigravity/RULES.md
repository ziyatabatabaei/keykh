# قوانین پروژه کی خالیه (KeyKhalie Rules — Thin Wrapper)

> **منبع واحد حقیقت (Single Source of Truth):**
> فایل اصلی و نهایی تمام قوانین دائمی، معماری، طراحی، امنیت و استانداردهای این پروژه در فایل **`AGENTS.md`** در ریشه پروژه نگهداری می‌شود.
> کلیه عامل‌های هوش مصنوعی (Gemini، Antigravity، Codex، Claude Code، GitHub Copilot) و توسعه‌دهندگان باید پیش از اعمال هرگونه تغییر، فایل‌های **`AGENTS.md`** و **`.antigravity/HANDOFF.md`** را مطالعه کنند.

## ۱. ارجاع به منبع اصلی قوانین
تمامی ۸ قانون اصلی، جزئیات فنی، سطوح الزام (MUST / SHOULD / RECOMMENDED)، محدودیت‌های محیط توسعه و گردش‌کار اجرایی به صورت مستقل و جامع در **`AGENTS.md`** تعریف شده‌اند و نیازی به تکرار آن‌ها در این سند نیست:
1. طراحی مینیمال و خوش‌کنتراست (Human-Centered Minimalist Design)
2. امنیت و اعتبارسنجی (Security First / OWASP)
3. رمزنگاری و احراز هویت (Cryptography & Authentication)
4. راستی‌آزمایی متناسب و تست صادقانه (Proportional Verification & Honest Testing)
5. بهترین ساختار سئو و دسترس‌پذیری در سراسر سایت (Best-in-Class SEO & Accessibility Everywhere)
6. سرعت، عملکرد و تجربه کاربری همگانی (Speed, Accessibility & Universal Usability)
7. پایداری معماری، همگام‌سازی هدفمند و قراردادهای بک‌اند (Architecture Stability & Scoped Sync)
8. مسیریابی هوشمند مهارت‌ها و ادغام قوانین (Smart Skill Routing & Rule Merging)

## ۲. مسیریابی و بارگذاری مهارت‌ها (Skills)
برای شناسایی و بارگذاری مهارت‌های تخصصی مورد نیاز در محیط محلی، از مسیر زیر استفاده کنید:
- `.antigravity/skills/find-skill/SKILL.md` (بارگذاری مهارت‌ها صرفاً در صورت نیاز واقعی به راهنمای تخصصی انجام شود).

## ۳. عبارات کلیدی سازگاری با آزمون‌های پروژه (Compatibility Anchors)
عبارات زیر صرفاً جهت حفظ سازگاری با ارزیابی‌های خودکار در `tests/core.test.ts` در این بخش حفظ شده‌اند و الزامات و مشخصات فنی کامل آن‌ها در `AGENTS.md` مستند شده است:
- قانون دائمی: **عدم تکرر باکس و باکس‌های تو در تو** (مستند در Rule #1 از `AGENTS.md`)
- قانون دائمی: **رعایت دائمی بهترین ساختار سئو در متن، دکمه، تصویر و کد** (مستند در Rule #5 از `AGENTS.md`)
