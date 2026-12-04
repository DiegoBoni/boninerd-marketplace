#!/usr/bin/env bash
# Publica una versión nueva de un plugin: sube la versión en plugin.json y marketplace.json,
# corre los tests, commitea, crea el tag <plugin>--v<versión> (convención de `claude plugin tag`) y hace push.
# El workflow de GitHub arma la Release con el .skill adjunto.
# Uso: scripts/release.sh <version> [plugin]     ej.: scripts/release.sh 1.1.0
set -euo pipefail
VERSION="${1:?Uso: scripts/release.sh <version> [plugin]}"
PLUGIN="${2:-agent-builder}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"
[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "La versión tiene que ser X.Y.Z" >&2; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "Hay cambios sin commitear: commitealos antes." >&2; exit 1; }
grep -q "## \[$VERSION\]" CHANGELOG.md || { echo "Falta la entrada ## [$VERSION] en CHANGELOG.md" >&2; exit 1; }
node -e '
const fs=require("fs"),[v,p]=process.argv.slice(1);
const pj=`plugins/${p}/.claude-plugin/plugin.json`,mj=".claude-plugin/marketplace.json";
const a=JSON.parse(fs.readFileSync(pj));a.version=v;fs.writeFileSync(pj,JSON.stringify(a,null,2)+"\n");
const m=JSON.parse(fs.readFileSync(mj));const e=m.plugins.find(x=>x.name===p);if(!e)throw new Error("plugin no listado");
e.version=v;fs.writeFileSync(mj,JSON.stringify(m,null,2)+"\n");' "$VERSION" "$PLUGIN"
(cd "plugins/$PLUGIN/skills/$PLUGIN" && node --test tests/agent-builder.test.js && node scripts/build-studio.js --check)
git add -A && git commit -m "release: $PLUGIN v$VERSION"
git tag -a "$PLUGIN--v$VERSION" -m "$PLUGIN v$VERSION"
git push origin HEAD "$PLUGIN--v$VERSION"
echo "Publicado $PLUGIN v$VERSION"
