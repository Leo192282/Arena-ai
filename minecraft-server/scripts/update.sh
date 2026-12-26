#!/usr/bin/env bash
# Update image PaperMC (mode Docker) ke versi terbaru lalu restart server.
# Data & world kamu di ./data TIDAK terhapus.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "💾 Membuat backup pengaman..."
./scripts/backup.sh || echo "⚠️  Backup dilewati/gagal — lanjut update."

echo "⬇️  Menarik image terbaru..."
docker compose pull

echo "♻️  Membuat ulang container..."
docker compose up -d

echo "✅ Selesai. Pantau log: docker compose logs -f"
