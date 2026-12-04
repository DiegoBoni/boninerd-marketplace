#!/usr/bin/env bash
# Empaqueta una skill del marketplace como .skill (zip) para subirla en Claude.ai / Cowork.
# Uso: scripts/package-skill.sh [plugin] [salida]   (por defecto: agent-builder → dist/agent-builder.skill)
set -euo pipefail
PLUGIN="${1:-agent-builder}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${2:-$ROOT/dist/$PLUGIN.skill}"
SKILLS="$ROOT/plugins/$PLUGIN/skills"
[ -d "$SKILLS/$PLUGIN" ] || { echo "No existe $SKILLS/$PLUGIN" >&2; exit 1; }
mkdir -p "$(dirname "$OUT")"; rm -f "$OUT"
case "$OUT" in /*) ;; *) OUT="$PWD/$OUT" ;; esac
(cd "$SKILLS" && zip -qr -X "$OUT" "$PLUGIN" -x '*.DS_Store')
echo "Listo: $OUT"
