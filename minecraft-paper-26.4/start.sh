#!/usr/bin/env bash
# Menjalankan server Paper 26.4. Ubah -Xmx sesuai RAM server kamu.
cd "$(dirname "$0")"
[ -f paper.jar ] || { echo "paper.jar tidak ada. Jalankan setup.sh dulu."; exit 1; }
if command -v java >/dev/null 2>&1; then JAVA=java
elif [ -x .venv/bin/python ]; then JAVA="$(.venv/bin/python -c 'import jdk4py;print(jdk4py.JAVA)')"
else echo "Java tidak ditemukan. Jalankan setup.sh."; exit 1; fi
if [ ! -f eula.txt ] || ! grep -q "eula=true" eula.txt; then
  echo "eula.txt belum disetujui: buka eula.txt dan ubah eula=false menjadi eula=true."
  echo "Setelah itu jalankan ./start.sh lagi."
  [ -f eula.txt ] || echo "eula=false" > eula.txt
  exit 1
fi
exec "$JAVA" -Xms4G -Xmx4G --add-modules=jdk.incubator.vector -XX:+UseG1GC -jar paper.jar --nogui
