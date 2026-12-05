#!/usr/bin/env bash
# Prepara una versión nueva de un plugin dentro de tu rama, sin publicar nada:
#   · sube la versión en plugins/<plugin>/.claude-plugin/plugin.json y en .claude-plugin/marketplace.json
#   · si el CHANGELOG tiene "## [Sin publicar]", lo convierte en "## [X.Y.Z] - AAAA-MM-DD"
# Commitealo con tu PR: al mergear a main, GitHub Actions crea el tag y la Release solo.
# Uso: scripts/bump-version.sh <version> [plugin]     ej.: scripts/bump-version.sh 1.1.0
set -euo pipefail
VERSION="${1:?Uso: scripts/bump-version.sh <version> [plugin]}"
PLUGIN="${2:-agent-builder}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"
[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "La versión tiene que ser X.Y.Z" >&2; exit 1; }
node -e '
const fs=require("fs"),[v,p,today]=process.argv.slice(1);
const pj=`plugins/${p}/.claude-plugin/plugin.json`,mj=".claude-plugin/marketplace.json";
const a=JSON.parse(fs.readFileSync(pj));a.version=v;fs.writeFileSync(pj,JSON.stringify(a,null,2)+"\n");
const m=JSON.parse(fs.readFileSync(mj));const e=m.plugins.find(x=>x.name===p);if(!e)throw new Error("plugin no listado en marketplace.json");
e.version=v;fs.writeFileSync(mj,JSON.stringify(m,null,2)+"\n");
let c=fs.readFileSync("CHANGELOG.md","utf8");
if(!c.includes(`## [${v}]`)&&c.includes("## [Sin publicar]")){c=c.replace("## [Sin publicar]",`## [${v}] - ${today}`);fs.writeFileSync("CHANGELOG.md",c);console.log(`CHANGELOG: "[Sin publicar]" ahora es [${v}]`);}
' "$VERSION" "$PLUGIN" "$(date +%F)"
grep -q "## \[$VERSION\]" CHANGELOG.md || { echo "Falta la entrada ## [$VERSION] en CHANGELOG.md (o una \"## [Sin publicar]\" para convertir)" >&2; exit 1; }
echo "$PLUGIN listo para v$VERSION. Commitealo: al mergear a main se publica solo."
