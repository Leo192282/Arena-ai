#!/usr/bin/env bash
# Menjalankan server Paper 26.3. Ubah RAM lewat env: XMS=2G XMX=2G ./start.sh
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
ARGS=(-Xms${XMS:-4G} -Xmx${XMX:-4G} -XX:+UseG1GC)
# jdk.incubator.vector hanya ada di JDK penuh; runtime jdk4py di .venv tidak memilikinya.
if "$JAVA" --list-modules 2>/dev/null | grep -q '^jdk\.incubator\.vector'; then
  ARGS+=(--add-modules=jdk.incubator.vector)
fi
exec "$JAVA" "${ARGS[@]}" -jar paper.jar --nogui
