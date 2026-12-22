## Handoff Summary
- **Goal completed**: Completed full security hardening across WordPress plugin, Next.js BFF, Nginx, and AuthModal, verified 0 tracked secrets in git history and 0 npm audit vulnerabilities (local only, not pushed).
- **Key updates**:
  - **WordPress (`class-kk-security.php`, `class-kk-auth.php`, `class-kk-booking-engine.php`, `class-kk-rest-api.php`)**: Added `get_client_ip` (trusting `X-KK-Client-IP` only with `X-KK-Internal-Secret`), `check_rate_limit` on register/appointments/contact-messages, forced `paymentVerified = false` on client booking creation, and rejected invalid `serviceId` instead of falling back to client price.
  - **Next.js BFF (`lib/requestSecurity.ts`, `api/kk/[...path]/route.ts`, `api/auth/{login,register}/route.ts`)**: Added strict `Origin`/`Referer`/`Sec-Fetch-Site` CSRF checks, query parameter allowlist, 4MB body cap, `X-KK-Client-IP` forwarding, and auth rate limiting.
  - **Nginx & UI (`deploy/nginx/keykhalie.conf`, `src/components/AuthModal.tsx`, `tests/core.test.ts`)**: Added CSP, `Permissions-Policy`, `server_tokens off`, HSTS `preload`, gated simulated Google login to `isPreviewSandbox`, and added test #27.
- **Always follow**: Rules in `.antigravity/RULES.md` & `AGENTS.md` (do not push to GitHub until user requests a versioned release).
- **Exact next step**: Await user review/approval for a versioned GitHub release or next feature/Next.js migration task.
