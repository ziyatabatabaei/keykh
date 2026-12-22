#!/usr/bin/env bash
# =============================================================================
# KeyKhalie Zero-Downtime Continuous Deployment Script
# Usage: bash /var/www/keykhalie-web/deploy/scripts/deploy-update.sh
# =============================================================================
set -euo pipefail

WEB_DIR="${KK_WEB_DIR:-/var/www/keykhalie-web}"
WP_DIR="${KK_WP_DIR:-/var/www/kk.keykhalie.ir}"
BRANCH="${KK_DEPLOY_BRANCH:-main}"

cd "$WEB_DIR"

echo "[1/6] Pulling latest verified code from origin/$BRANCH..."
git fetch origin "$BRANCH"
git checkout "$BRANCH"
git pull --ff-only origin "$BRANCH"

echo "[2/6] Installing Node dependencies..."
if [ -f "package-lock.json" ]; then
  npm ci --no-audit --no-fund
else
  npm install --no-audit --no-fund
fi

echo "[3/6] Running test suite, type check, and production build..."
npm test
npm run lint
npm run build

echo "[4/6] Syncing Headless WordPress plugin (keykhalie-core)..."
if [ -d "$WP_DIR/wp-content/plugins" ] && [ -d "$WEB_DIR/wordpress-plugin/keykhalie-core" ]; then
  mkdir -p "$WP_DIR/wp-content/plugins/keykhalie-core"
  if command -v rsync >/dev/null 2>&1; then
    rsync -a --delete "$WEB_DIR/wordpress-plugin/keykhalie-core/" "$WP_DIR/wp-content/plugins/keykhalie-core/"
  else
    cp -R "$WEB_DIR/wordpress-plugin/keykhalie-core/"* "$WP_DIR/wp-content/plugins/keykhalie-core/"
  fi
  chown -R www-data:www-data "$WP_DIR/wp-content/plugins/keykhalie-core"
  if command -v wp >/dev/null 2>&1 && wp core is-installed --path="$WP_DIR" --allow-root >/dev/null 2>&1; then
    wp plugin activate keykhalie-core --path="$WP_DIR" --allow-root || true
    wp rewrite flush --hard --path="$WP_DIR" --allow-root || true
  fi
fi

echo "[5/6] Reloading PM2 application gracefully..."
if [ ! -x "$WEB_DIR/node_modules/.bin/next" ] || [ ! -d "$WEB_DIR/.next" ]; then
  echo "ERROR: Next.js build output (.next) or binary not found. Complete the Vite -> Next.js app shell migration before running deploy-update.sh." >&2
  exit 1
fi
if pm2 describe keykhalie-web >/dev/null 2>&1; then
  pm2 reload "$WEB_DIR/deploy/pm2/ecosystem.config.cjs" --update-env
else
  pm2 start "$WEB_DIR/deploy/pm2/ecosystem.config.cjs"
  pm2 save
fi

echo "[6/6] Running local health checks..."
curl -fsS http://127.0.0.1:3000 >/dev/null && echo "Frontend UP (127.0.0.1:3000)"
if [ -n "${WP_BASE_URL:-}" ]; then
  curl -fsS "${WP_BASE_URL%/}/wp-json/kk/v1/health" >/dev/null && echo "WordPress kk/v1 REST UP"
fi

echo "Deployment completed successfully."
