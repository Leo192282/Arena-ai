#!/usr/bin/env bash
# Backup folder data server (mode Docker: ./data) menjadi tar.gz bertimestamp.
# Pakai: ./scripts/backup.sh
# Hasil: ./backups/minecraft-YYYYmmdd-HHMMSS.tar.gz  (backup >30 hari dihapus otomatis)
set -euo pipefail

cd "$(dirname "$0")/.."
DATA_DIR="${DATA_DIR:-./data}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
mkdir -p "$BACKUP_DIR" "$DATA_DIR"

STAMP=$(date +%Y%m%d-%H%M%S)
OUT="$BACKUP_DIR/minecraft-$STAMP.tar.gz"

echo "💾 Membackup $DATA_DIR -> $OUT ..."
# Kecualikan cache & log agar backup kecil & cepat
tar -czf "$OUT" \
  --exclude='*/cache' --exclude='*/logs' --exclude='*/backups' \
  -C "$(dirname "$DATA_DIR")" "$(basename "$DATA_DIR")"

echo "✅ Selesai: $OUT ($(du -h "$OUT" | cut -f1))"

# Retensi: hapus backup lebih tua dari 30 hari
find "$BACKUP_DIR" -name 'minecraft-*.tar.gz' -type f -mtime +30 -print -delete || true
echo "ℹ️  Backup lama (>30 hari) sudah dibersihkan."
