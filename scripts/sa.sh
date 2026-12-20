#!/usr/bin/env bash
# Pintasan menjalankan skill stickman di sandbox ini:
#   ./scripts/sa.sh check --test
#   ./scripts/sa.sh make stickman_projects/demo_sandbox --res 720p
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SKILL="$ROOT/.claude/skills/creative-aldi-stickman-animation"
ENV_SH="${SA_SANDBOX_DIR:-$HOME/.local/share/sa-sandbox}/env.sh"

if [[ ! -f "$ENV_SH" ]]; then
  echo "! tools sandbox belum ada — jalankan dulu: ./scripts/sandbox-setup.sh" >&2
  exit 1
fi
# shellcheck disable=SC1090
source "$ENV_SH"
exec "$SKILL/.venv/bin/python" "$SKILL/scripts/sa.py" "$@"
