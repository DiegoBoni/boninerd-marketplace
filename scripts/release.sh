#!/usr/bin/env bash
# Publica una versión nueva de un plugin directo desde main (sin PR): sube la versión (bump-version.sh),
# corre los tests, commitea, crea el tag <plugin>--v<versión> (convención de `claude plugin tag`) y hace push.
# El workflow de GitHub arma la Release con el .skill adjunto.
# Con PR no hace falta: corré scripts/bump-version.sh en tu rama y al mergear se publica solo.
# Uso: scripts/release.sh <version> [plugin]     ej.: scripts/release.sh 1.1.0
set -euo pipefail
VERSION="${1:?Uso: scripts/release.sh <version> [plugin]}"
PLUGIN="${2:-agent-builder}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"
[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "La versión tiene que ser X.Y.Z" >&2; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "Hay cambios sin commitear: commitealos antes." >&2; exit 1; }
scripts/bump-version.sh "$VERSION" "$PLUGIN"
(cd "plugins/$PLUGIN/skills/$PLUGIN" && node --test tests/*.test.js && node scripts/build-studio.js --check)
git add -A && { git diff --cached --quiet || git commit -m "release: $PLUGIN v$VERSION"; }
git tag -a "$PLUGIN--v$VERSION" -m "$PLUGIN v$VERSION"
git push origin HEAD "$PLUGIN--v$VERSION"
echo "Publicado $PLUGIN v$VERSION"
