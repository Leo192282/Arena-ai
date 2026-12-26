#!/usr/bin/env bash
# Menjalankan server Paper 26.4. Ubah -Xmx sesuai RAM server kamu.
cd "$(dirname "$0")"
if [ ! -f paper.jar ]; then echo "paper.jar tidak ada. Jalankan setup.sh dulu."; exit 1; fi
if [ ! -f eula.txt ] || ! grep -q "eula=true" eula.txt; then
  echo "eula.txt belum disetujui. Jalankan server sekali, lalu ubah 'eula=false' menjadi 'eula=true' di eula.txt."
fi
exec java -Xms4G -Xmx4G --add-modules=jdk.incubator.vector -XX:+UseG1GC -jar paper.jar --nogui
