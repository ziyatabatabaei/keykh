---
name: vps-deploy-and-sync
description: Autonomous server setup, Next.js + Headless WordPress deployment, SSL/Nginx configuration, and GitHub-to-VPS live update playbook for Google Antigravity.
---

# KeyKhalie Autonomous VPS Deployment & Live Sync (Google Antigravity)

## When to use
Use whenever the user asks Antigravity to:
- Set up a fresh Linux VPS for `keykhalie.ir` (`*.keykhalie.ir` + `kk.keykhalie.ir`)
- Install/activate the Headless WordPress backend and `keykhalie-core` plugin
- Migrate/start the Next.js frontend with PM2 & Nginx
- Apply any code changes, UI edits, or plugin updates directly onto the live server

## Pre-Flight Rules (Always Verify Before Touching Server)
1. **Check Local Build & Tests First**: Always run `npm test`, `npm run lint`, and `npm run build` cleanly before pushing or deploying.
2. **Never Commit Secrets**: Verify `.env.local`, SSH keys, database passwords, and `KK_INTERNAL_API_SECRET` are NEVER committed to GitHub.
3. **Preserve User Data**: Never overwrite `wp-content/uploads`, MariaDB databases, or `.env.local` during updates.

## Part A — First-Time Full Server Setup (Fresh Ubuntu VPS)
1. **SSH Verification & Clone**:
   - Connect via SSH to `/var/www/keykhalie-web` and clone the GitHub repository (`main` branch).
2. **Run Idempotent Bootstrap**:
   - Execute `bash /var/www/keykhalie-web/deploy/scripts/server-bootstrap.sh`.
3. **Provision MariaDB & WordPress (`kk.keykhalie.ir`)**:
   - Generate strong random DB password and `KK_INTERNAL_API_SECRET` (`openssl rand -hex 32`).
   - Create DB `keykhalie_wp` + dedicated least-privilege DB user.
   - Configure `/var/www/kk.keykhalie.ir/wp-config.php` (`wp config create`) and add `define('KK_INTERNAL_API_SECRET', '<secret>');` + `define('KK_FRONTEND_URL', 'https://keykhalie.ir');`.
   - Complete `wp core install` for `https://kk.keykhalie.ir`, set permalink structure `/%postname%/`, and activate `keykhalie-core` (`wp plugin activate keykhalie-core`).
4. **Configure Frontend Environment (`/var/www/keykhalie-web/.env.local`)**:
   - Copy `.env.example` to `.env.local`, set `WP_BASE_URL="https://kk.keykhalie.ir"`, matching `KK_INTERNAL_API_SECRET`, and a fresh `AUTH_COOKIE_SECRET`.
5. **Convert/Sync Next.js App Router Blueprint**:
   - Ensure Next.js routes (`deploy/nextjs-blueprint/middleware.ts`, `next.config.ts`, `app/api/kk/[...path]/route.ts`) are wired cleanly in the Next.js production target or build, preserving all components under `src/`.
6. **Nginx + Wildcard SSL + PM2**:
   - Install `/var/www/keykhalie-web/deploy/nginx/keykhalie.conf` into `/etc/nginx/sites-available/keykhalie.conf` and symlink to `sites-enabled/`.
   - Issue TLS certificates (`certbot` for `keykhalie.ir`, `kk.keykhalie.ir`, and wildcard `*.keykhalie.ir` via DNS-01 or Cloudflare plugin).
   - `nginx -t && systemctl reload nginx`.
   - Start `pm2 start /var/www/keykhalie-web/deploy/pm2/ecosystem.config.cjs && pm2 save && pm2 startup`.
7. **Post-Deploy Verification**:
   - Check `curl -fsS https://kk.keykhalie.ir/wp-json/kk/v1/health` returns `{"ok":true,...}`.
   - Check `curl -fsS https://kk.keykhalie.ir/wp-json/kk/v1/bootstrap` returns valid JSON.
   - Check `https://keykhalie.ir` and a tenant subdomain `https://barber.keykhalie.ir` return HTTP 200.

## Part B — Continuous Updates ("تغییرات جدید رو روی سرور اعمال کن")
1. Apply requested edits locally/in Antigravity, update `.antigravity/HANDOFF.md`, and verify:
   ```bash
   npm test && npm run lint && npm run build
   ```
2. Commit & push cleanly to `main` (never commit `.env*` other than `.env.example`).
3. SSH into the server and execute:
   ```bash
   bash /var/www/keykhalie-web/deploy/scripts/deploy-update.sh
   ```
4. Confirm zero errors in `pm2 logs keykhalie-web --lines 25` and HTTP 200 healthchecks.
