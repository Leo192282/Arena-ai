#!/usr/bin/env bash
# Menjalankan server Paper 26.4.
# Heap default: 75% RAM fisik, maksimal 4G (override: PAPER_MEM=6G ./start.sh).
cd "$(dirname "$0")"
[ -f paper.jar ] || { echo "paper.jar tidak ada. Jalankan setup.sh dulu."; exit 1; }

if command -v java >/dev/null 2>&1; then JAVA=java
elif [ -x .venv/bin/python ]; then JAVA="$(.venv/bin/python -c 'import jdk4py;print(jdk4py.JAVA)')"
else echo "Java tidak ditemukan. Jalankan setup.sh."; exit 1; fi

# Tentukan ukuran heap kalau PAPER_MEM tidak di-set.
if [ -z "${PAPER_MEM:-}" ]; then
  TOTAL_MB=2048
  [ -r /proc/meminfo ] && TOTAL_MB="$(awk '/^MemTotal:/{print int($2/1024)}' /proc/meminfo)"
  HEAP_MB=$(( TOTAL_MB * 75 / 100 ))
  [ "$HEAP_MB" -gt 4096 ] && HEAP_MB=4096
  [ "$HEAP_MB" -lt 1024 ] && HEAP_MB=1024
  PAPER_MEM="${HEAP_MB}M"
fi
XMS="${PAPER_XMS:-1G}"

if [ ! -f eula.txt ] || ! grep -q "^eula=true" eula.txt; then
  echo "eula.txt belum disetujui: buka eula.txt dan ubah eula=false menjadi eula=true."
  echo "Setelah itu jalankan ./start.sh lagi."
  [ -f eula.txt ] || echo "eula=false" > eula.txt
  exit 1
fi

# Flag Vector API hanya dipakai kalau modulnya memang ada (JRE jlink jdk4py tidak punya,
# dan -XX:+UseG1GC sudah default di Java 25).
EXTRA=()
if "$JAVA" --list-modules 2>/dev/null | grep -q '^jdk\.incubator\.vector@'; then
  EXTRA+=(--add-modules=jdk.incubator.vector)
fi

echo "Memori: -Xms${XMS} -Xmx${PAPER_MEM}${EXTRA[*]:+ (${EXTRA[*]})}"
exec "$JAVA" -Xms"$XMS" -Xmx"$PAPER_MEM" "${EXTRA[@]}" -XX:+UseG1GC -jar paper.jar --nogui
