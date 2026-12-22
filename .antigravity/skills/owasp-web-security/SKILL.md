---
name: owasp-web-security
description: OWASP Top 10 security guardrails covering input validation, XSS prevention, access control, secrets hygiene, and safe URL/file handling for KeyKhalie.
---

# OWASP Web Security — KeyKhalie

## When to use
Use whenever writing or reviewing forms, authentication, role panels, dynamic URLs, file uploads, storage adapters, or backend API routes.

## Mandatory Guardrails
1. **Input Validation & Safe Rendering**: Never use `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write`, or `eval`. Validate phone numbers, slugs, prices, durations, and image URLs (`/` or `https:` or raster `data:image/*` only; block `javascript:` and `svg+xml`).
2. **Access Control & Ownership**: Enforce strict role checks (`customer`, `manager`, `admin`) and tenant ownership verification on every protected mutation—always server-side once connected to WordPress/Next.js.
3. **Secrets Hygiene**: Zero hardcoded API keys, private tokens, or credentials in frontend code or Git. Keep server secrets exclusively in environment variables.
4. **Safe Uploads**: Restrict uploaded gallery images to safe raster MIME types and reasonable file size limits before reading or sending to storage.
5. **No Wildcard CORS / Unsafe Links**: Reject `Access-Control-Allow-Origin: *` on authenticated routes; add `rel="noopener noreferrer"` on external links.
