#!/usr/bin/env bash
# Build APK ScanHarga di komputer lokal (butuh JDK 21 + Android SDK + Node.js >= 24 untuk cap sync).
# Jalankan dari root repo:  bash scripts/build-apk-local.sh
set -euo pipefail
cd "$(dirname "$0")/.."

npm ci
npx cap sync android
cd android
chmod +x gradlew
./gradlew assembleDebug
mkdir -p ../dist-apk
cp app/build/outputs/apk/debug/app-debug.apk ../dist-apk/ScanHarga.apk
echo "APK jadi: dist-apk/ScanHarga.apk"
