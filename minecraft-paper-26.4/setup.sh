#!/usr/bin/env bash
# Setup PaperMC 26.4: siapkan Java 25 (jika belum ada) dan unduh paper.jar.
#
# Pakai:
#   bash setup.sh              # ambil build terbaru dari API PaperMC
#   bash setup.sh --locked     # pakai URL + SHA-256 dari paper-build.lock (tanpa API)
#   PAPER_BUILD=71 bash setup.sh   # pin build tertentu
#   bash setup.sh --force      # unduh ulang walau paper.jar sudah ada
set -euo pipefail
cd "$(dirname "$0")"

VERSION="${PAPER_VERSION:-26.4}"
BUILD="${PAPER_BUILD:-latest}"
FORCE=0
LOCKED=0
for arg in "$@"; do
  case "$arg" in
    --force|-f) FORCE=1 ;;
    --locked) LOCKED=1 ;;
    -h|--help) sed -n '2,9p' "$0"; exit 0 ;;
    *) echo "Argumen tidak dikenal: $arg (lihat bash setup.sh --help)"; exit 2 ;;
  esac
done

API="https://fill.papermc.io/v3/projects/paper/versions/${VERSION}/builds"
say() { printf '%s\n' "$*"; }
die() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }

sha256_of() { python3 -c 'import hashlib,sys;h=hashlib.sha256();f=open(sys.argv[1],"rb");
[h.update(b) for b in iter(lambda: f.read(1<<20), b"")];print(h.hexdigest())' "$1"; }

# ---------------------------------------------------------------- 1. Java 25
if ! command -v java >/dev/null 2>&1; then
  say "Java tidak ditemukan. Menyiapkan Java 25 (Temurin) lewat Python venv (.venv)..."
  command -v python3 >/dev/null || die "python3 belum terpasang."
  [ -d .venv ] || python3 -m venv .venv
  .venv/bin/pip install -q -r requirements.txt
  JAVA="$(.venv/bin/python -c 'import jdk4py;print(jdk4py.JAVA)')"
  say "Java siap: $("$JAVA" -version 2>&1 | head -1)"
fi

# ------------------------------------------------------- 2. info build + SHA
command -v curl >/dev/null || die "curl belum terpasang."
command -v python3 >/dev/null || die "python3 belum terpasang."

META=""
if [ "$LOCKED" = 0 ] && [ -z "${PAPER_URL:-}" ]; then
  say "Mengambil info build Paper ${VERSION} (${BUILD}) dari PaperMC API..."
  if RAW="$(curl -fsSL --connect-timeout 15 --retry 2 --retry-delay 2 "$API/$BUILD" 2>/dev/null)"; then
    META="$(python3 - "$RAW" <<'PY'
import json, sys
d = json.loads(sys.argv[1])
dl = d["downloads"]["server:default"]
print(dl["url"])
print(dl["checksums"]["sha256"])
print(d.get("id", "?"))
print(dl.get("name", ""))
print(dl.get("size", ""))
print(d.get("channel", ""))
PY
)"
  else
    say "API PaperMC tidak bisa dihubungi, pakai snapshot di paper-build.lock."
    LOCKED=1
  fi
fi

if [ "$LOCKED" = 1 ]; then
  [ -f paper-build.lock ] || die "paper-build.lock tidak ada."
  set -a; . ./paper-build.lock; set +a
  URL="$PAPER_URL"; SHA256="$PAPER_SHA256"; BUILD_ID="$PAPER_BUILD"
  NAME="$PAPER_NAME"; SIZE="$PAPER_SIZE"; CHANNEL="$PAPER_CHANNEL"
else
  { read -r URL; read -r SHA256; read -r BUILD_ID; read -r NAME; read -r SIZE; read -r CHANNEL; } <<<"$META"
fi

[ -n "${URL:-}" ] && [ -n "${SHA256:-}" ] || die "Info build tidak lengkap."
say "Build ${BUILD_ID} (${CHANNEL:-?}) — ${NAME:-paper.jar} — $(( ${SIZE:-0} / 1024 / 1024 )) MB"

# ------------------------------------------------------------ 3. paper.jar
if [ -f paper.jar ] && [ "$FORCE" = 0 ]; then
  if python3 -c 'import zipfile,sys;sys.exit(0 if zipfile.is_zipfile("paper.jar") else 1)' 2>/dev/null; then
    say "paper.jar sudah ada dan valid, dilewati. (pakai --force untuk unduh ulang)"
    say "Selesai. Jalankan ./start.sh"
    exit 0
  fi
  say "paper.jar ada tapi bukan jar valid — mengunduh ulang."
fi

say "Mengunduh $URL"
rm -f paper.jar.part
if ! curl -fL --progress-bar --connect-timeout 20 --retry 3 --retry-delay 2 \
      -C - -o paper.jar.part "$URL"; then
  rm -f paper.jar.part
  cat >&2 <<EOF
ERROR: unduhan gagal. Server ini mungkin tidak bisa menghubungi fill-data.papermc.io
(proxy/firewall/koneksi). Coba cara manual:

  1) Buka di browser:  $URL
  2) Simpan sebagai:   paper.jar   (di folder ini)
  3) Cek SHA-256:      $SHA256

Lalu jalankan ./start.sh
EOF
  exit 1
fi

GOT="$(sha256_of paper.jar.part)"
if [ "$GOT" != "$SHA256" ]; then
  rm -f paper.jar.part
  die "Checksum tidak cocok (dapat $GOT, harus $SHA256). File dihapus."
fi
mv paper.jar.part paper.jar
say "Checksum OK (${SHA256:0:16}...)."
say "Selesai. Jalankan ./start.sh"
