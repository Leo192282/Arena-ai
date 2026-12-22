#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# Instal LENGKAP skill "Creative Aldi Stickman Animation" di komputermu sendiri.
# Dijalankan di terminal biasa (bukan sandbox). Semua unduhan dari sumber resmi:
#   git        → https://github.com/aldisansss/creative-aldi-stickman-animation
#   PyPI       → playwright, pillow, numpy (venv milik skill)
#   Playwright → python -m playwright install chromium
#   npm        → three (registry.npmjs.org)
#   FFmpeg     → winget Gyan.FFmpeg / brew / apt  (hanya bila --system-deps)
#   Blender    → winget BlenderFoundation.Blender / brew --cask blender / snap
#                (hanya bila --blender dan komputermu mumpuni: GPU + RAM >= 8 GB)
#
# Pakai:
#   bash setup-stickman.sh                     # Claude Code scope user (~/.claude/skills)
#   bash setup-stickman.sh --scope project     # .claude/skills di folder ini
#   bash setup-stickman.sh --blender           # + instal Blender (engine 3D semi-realistis)
#   bash setup-stickman.sh --skip-deps         # jangan pasang FFmpeg/Node via package manager
#
# Windows (PowerShell):  bash setup-stickman.sh  →  lihat catatan di akhir file ini.
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

REPO_URL="https://github.com/aldisansss/creative-aldi-stickman-animation"
WORK_DIR="${STICKMAN_WORKDIR:-$HOME/stickman}"
SCOPE_ARGS=(--scope user)
EXTRA=()

for a in "$@"; do
  case "$a" in
    --scope) shift_scope=1 ;;
    project|user) SCOPE_ARGS=(--scope "$a") ;;
    --blender) EXTRA+=(--blender) ;;
    --skip-deps) ;;
    --system-deps) EXTRA+=(--system-deps) ;;
    *) echo "Argumen tidak dikenal: $a" >&2; exit 2 ;;
  esac
done
# default: izinkan instal FFmpeg/Node.js lewat package manager resmi
[[ " ${EXTRA[*]-} " != *"--system-deps"* && " ${EXTRA[*]-} " != *"--skip-deps"* ]] && EXTRA+=(--system-deps)

PY="$(command -v python3 || command -v python || true)"
[[ -z "$PY" ]] && { echo "Python 3.9+ tidak ditemukan. Instal dari https://www.python.org/downloads/"; exit 1; }

echo "═══ [0] Prasyarat ═══"
"$PY" --version
for t in ffmpeg ffprobe node npm git; do
  printf "  %-8s %s\n" "$t" "$(command -v "$t" >/dev/null && $t --version 2>/dev/null | head -n1 | cut -c1-60 || echo 'BELUM ADA')"
done

mkdir -p "$WORK_DIR" && cd "$WORK_DIR"
if [[ -d creative-aldi-stickman-animation/.git ]]; then
  echo -e "\n═══ [1] Update repo (sudah ada) ═══"
  git -C creative-aldi-stickman-animation fetch --depth 1 origin main
  git -C creative-aldi-stickman-animation reset --hard origin/main
else
  echo -e "\n═══ [1] Clone repo resmi ═══"
  git clone --depth 1 "$REPO_URL" creative-aldi-stickman-animation
fi
cd creative-aldi-stickman-animation

echo -e "\n═══ [2] Rencana + status (tidak mengubah apa pun) ═══"
"$PY" install.py --plan

echo -e "\n═══ [3] Instal ═══"
"$PY" install.py --yes "${SCOPE_ARGS[@]}" "${EXTRA[@]}"

echo -e "\n═══ [4] Verifikasi (jangan pakai mode apa pun sebelum lulus di sini) ═══"
SKILL_DIR="$HOME/.claude/skills/creative-aldi-stickman-animation"
[[ " ${SCOPE_ARGS[*]} " == *"project"* ]] && SKILL_DIR="$PWD/.claude/skills/creative-aldi-stickman-animation"
[[ "${EXTRA[*]}" == *"--scope project"* ]] && SKILL_DIR="$PWD/.claude/skills/creative-aldi-stickman-animation"
"$PY" "$SKILL_DIR/scripts/sa.py" check --test || true

cat <<EOF

═══ Selesai ═══
Skill : $SKILL_DIR
Paket Claude.ai : $PWD/dist/creative-aldi-stickman-animation.skill  (+ .zip cadangan)

Langkah pakai:
  • Claude Code → buka sesi baru, ketik:  Mulai
  • Claude.ai   → seret file .skill ke chat → klik "Save plugin"
                  (bila tombol tak muncul: Customize → Skills → + → Create skill → Upload a skill)

Windows (tanpa bash) — jalankan di PowerShell:
  git clone --depth 1 $REPO_URL
  cd creative-aldi-stickman-animation
  py install.py --plan
  py install.py --yes --system-deps          # + --blender bila komputermu mumpuni
  py "\$env:USERPROFILE\.claude\skills\creative-aldi-stickman-animation\scripts\sa.py" check --test
EOF
