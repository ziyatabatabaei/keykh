#!/usr/bin/env bash
# =============================================================================
# KeyKhalie Automated Backup & Restore Script (MySQL + WP Uploads + Env)
# Usage:
#   bash deploy/scripts/backup-restore.sh backup
#   bash deploy/scripts/backup-restore.sh restore /var/backups/keykhalie/<timestamp>
# =============================================================================
set -euo pipefail

ACTION="${1:-backup}"
TARGET_DIR="${2:-}"

BACKUP_ROOT="${KK_BACKUP_DIR:-/var/backups/keykhalie}"
WEB_DIR="${KK_WEB_DIR:-/var/www/keykhalie-web}"
WP_DIR="${KK_WP_DIR:-/var/www/kk.keykhalie.ir}"
DB_NAME="${KK_DB_NAME:-keykhalie_wp}"
DB_USER="${KK_DB_USER:-root}"
RETENTION_DAYS="${KK_BACKUP_RETENTION_DAYS:-14}"

run_backup() {
  local stamp
  stamp="$(date +%Y%m%d-%H%M%S)"
  local dest="$BACKUP_ROOT/$stamp"
  mkdir -p "$dest"
  chmod 700 "$dest"

  echo "[1/4] Backing up MySQL database ($DB_NAME)..."
  if command -v mysqldump >/dev/null 2>&1; then
    mysqldump --single-transaction --quick -u "$DB_USER" "$DB_NAME" | gzip -9 > "$dest/database.sql.gz"
  else
    echo "Warning: mysqldump not found; skipping SQL export." >&2
  fi

  echo "[2/4] Backing up WordPress uploads..."
  if [ -d "$WP_DIR/wp-content/uploads" ]; then
    tar -czf "$dest/wp-uploads.tar.gz" -C "$WP_DIR/wp-content" uploads
  fi

  echo "[3/4] Backing up environment configuration..."
  if [ -f "$WEB_DIR/.env.local" ]; then
    cp "$WEB_DIR/.env.local" "$dest/web.env.local"
    chmod 600 "$dest/web.env.local"
  fi
  if [ -f "$WP_DIR/wp-config.php" ]; then
    cp "$WP_DIR/wp-config.php" "$dest/wp-config.php"
    chmod 600 "$dest/wp-config.php"
  fi

  echo "[4/4] Pruning backups older than $RETENTION_DAYS days..."
  find "$BACKUP_ROOT" -mindepth 1 -maxdepth 1 -type d -mtime +"$RETENTION_DAYS" -exec rm -rf {} + || true

  echo "Backup completed cleanly at: $dest"
}

run_restore() {
  if [ -z "$TARGET_DIR" ] || [ ! -d "$TARGET_DIR" ]; then
    echo "Usage: $0 restore /path/to/backup-dir" >&2
    exit 1
  fi

  if [ -f "$TARGET_DIR/database.sql.gz" ]; then
    echo "[1/3] Restoring MySQL database ($DB_NAME)..."
    gunzip -c "$TARGET_DIR/database.sql.gz" | mysql -u "$DB_USER" "$DB_NAME"
  fi

  if [ -f "$TARGET_DIR/wp-uploads.tar.gz" ]; then
    echo "[2/3] Restoring WordPress uploads..."
    mkdir -p "$WP_DIR/wp-content"
    tar -xzf "$TARGET_DIR/wp-uploads.tar.gz" -C "$WP_DIR/wp-content"
    chown -R www-data:www-data "$WP_DIR/wp-content/uploads"
  fi

  if [ -f "$TARGET_DIR/web.env.local" ]; then
    echo "[3/3] Restoring Next.js .env.local..."
    cp "$TARGET_DIR/web.env.local" "$WEB_DIR/.env.local"
    chmod 600 "$WEB_DIR/.env.local"
  fi

  echo "Restore completed from: $TARGET_DIR"
}

case "$ACTION" in
  backup)
    run_backup
    ;;
  restore)
    run_restore
    ;;
  *)
    echo "Unknown action: $ACTION (expected: backup | restore)" >&2
    exit 1
    ;;
esac
