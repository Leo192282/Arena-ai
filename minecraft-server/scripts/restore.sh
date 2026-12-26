#!/usr/bin/env bash
# Restore backup. PERINGATAN: menimpa isi ./data saat ini!
# Pakai: ./scripts/restore.sh backups/minecraft-20260101-120000.tar.gz
set -euo pipefail

cd "$(dirname "$0")/.."
FILE="${1:-}"
[ -n "$FILE" ] && [ -f "$FILE" ] || { echo "❌ Pakai: $0 <file-backup.tar.gz>"; exit 1; }

echo "⚠️  PERINGATAN: operasi ini MENGHENTIKAN server dan MENIMPA ./data."
printf "Ketik 'restore' untuk lanjut: "
read -r CONFIRM
[ "$CONFIRM" = "restore" ] || { echo "Dibatalkan."; exit 0; }

# Buat backup pengaman sebelum menimpa
./scripts/backup.sh || true

echo "⏹️  Menghentikan server..."
docker compose down 2>/dev/null || true

echo "♻️  Menghapus data lama & mengekstrak backup..."
rm -rf ./data
mkdir -p ./data
tar -xzf "$FILE" -C .
# Struktur tar dari backup.sh: folder ./data/...
[ -d ./data ] || { echo "❌ Format backup tak dikenal (folder data/ tidak ditemukan)."; exit 1; }

echo "✅ Restore selesai. Menjalankan server..."
docker compose up -d
echo "   Pantau dengan: docker compose logs -f"
