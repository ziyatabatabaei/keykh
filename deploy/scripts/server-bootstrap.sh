#!/usr/bin/env bash
# =============================================================================
# KeyKhalie Initial Ubuntu VPS Bootstrap Script (Ubuntu 22.04 / 24.04)
# Idempotent setup for: Node.js 22 LTS + PM2 + Nginx + PHP 8.2 + MariaDB + WP-CLI
# Intended to be executed by Google Antigravity or server admin on a fresh VPS.
# =============================================================================
set -euo pipefail

WEB_DIR="/var/www/keykhalie-web"
WP_DIR="/var/www/kk.keykhalie.ir"
DOMAIN="${KK_DOMAIN:-keykhalie.ir}"
WP_DOMAIN="${KK_WP_DOMAIN:-kk.keykhalie.ir}"

echo "[1/6] Installing system packages (Nginx, MariaDB, PHP-FPM, Certbot, Git)..."
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl git unzip nginx mariadb-server certbot python3-certbot-nginx \
  php8.2-fpm php8.2-mysql php8.2-curl php8.2-mbstring php8.2-xml php8.2-zip php8.2-gd php8.2-intl || \
  apt-get install -y curl git unzip nginx mariadb-server certbot python3-certbot-nginx \
  php-fpm php-mysql php-curl php-mbstring php-xml php-zip php-gd php-intl

if ! command -v node >/dev/null 2>&1 || [ "$(node -v | sed 's/v//' | cut -d. -f1)" -lt 20 ]; then
  echo "[2/6] Installing Node.js 22 LTS & PM2..."
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi

if ! command -v pm2 >/dev/null 2>&1; then
  npm install -g pm2
fi

if ! command -v wp >/dev/null 2>&1; then
  echo "[3/6] Installing WP-CLI..."
  curl -fsSL https://raw.githubusercontent.com/wp-cli/builds/gh-pages/phar/wp-cli.phar -o /usr/local/bin/wp
  chmod +x /usr/local/bin/wp
fi

echo "[4/6] Preparing directories ($WEB_DIR and $WP_DIR)..."
mkdir -p "$WEB_DIR" "$WP_DIR" /var/www/certbot

if [ ! -f "$WP_DIR/wp-load.php" ]; then
  echo "[5/6] Downloading WordPress core into $WP_DIR..."
  wp core download --path="$WP_DIR" --locale=fa_IR --allow-root
fi

if [ -d "$WEB_DIR/wordpress-plugin/keykhalie-core" ]; then
  echo "[6/6] Syncing keykhalie-core plugin into WordPress plugins directory..."
  mkdir -p "$WP_DIR/wp-content/plugins/keykhalie-core"
  if command -v rsync >/dev/null 2>&1; then
    rsync -a --delete "$WEB_DIR/wordpress-plugin/keykhalie-core/" "$WP_DIR/wp-content/plugins/keykhalie-core/"
  else
    cp -R "$WEB_DIR/wordpress-plugin/keykhalie-core/"* "$WP_DIR/wp-content/plugins/keykhalie-core/"
  fi
fi

chown -R www-data:www-data "$WP_DIR"

echo "Bootstrap prerequisites completed."
echo "Next steps for Antigravity:"
echo "  1) Create MariaDB database + user and configure $WP_DIR/wp-config.php (including KK_INTERNAL_API_SECRET)."
echo "  2) Activate plugin: wp plugin activate keykhalie-core --path=$WP_DIR --allow-root"
echo "  3) Write $WEB_DIR/.env.local from .env.example with generated secrets."
echo "  4) Install Nginx config (/etc/nginx/sites-available/keykhalie.conf), issue SSL certs, build Next.js, and start PM2."
