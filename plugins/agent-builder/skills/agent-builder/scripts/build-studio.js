#!/usr/bin/env node
/*
 * build-studio.js — arma studio/agent-studio.html (un solo archivo, sin dependencias de red salvo la tipografía)
 * inyectando scripts/agent-spec.js dentro de studio/studio.src.html.
 *
 *   node scripts/build-studio.js                      → escribe studio/agent-studio.html
 *   node scripts/build-studio.js --check              → falla (exit 1) si agent-studio.html está desactualizado
 *   node scripts/build-studio.js --artifact <salida>  → variante "fragmento" para publicar como Artifact de claude.ai
 *                                                       (sin <!doctype>, <html>, <head>, <body>; el publicador los agrega)
 */
'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const SRC = path.join(root, 'studio', 'studio.src.html');
const SPEC = path.join(root, 'scripts', 'agent-spec.js');
const OUT = path.join(root, 'studio', 'agent-studio.html');
const MARKER = '/*@inline:agent-spec*/';

function build() {
  const src = fs.readFileSync(SRC, 'utf8');
  if (src.indexOf(MARKER) === -1) throw new Error('studio.src.html no contiene el marcador ' + MARKER);
  const spec = fs.readFileSync(SPEC, 'utf8').replace(/<\/script/gi, '<\\/script');
  // split/join: evita que "$&" y similares dentro del spec se interpreten como patrones de reemplazo
  return src.split(MARKER).join(spec);
}

function toArtifactFragment(html) {
  return html
    .replace(/<!doctype[^>]*>\s*/i, '')
    .replace(/<html[^>]*>\s*/i, '')
    .replace(/<head>\s*/i, '')
    .replace(/<meta charset[^>]*>\s*/i, '')
    .replace(/<meta name="viewport"[^>]*>\s*/i, '')
    .replace(/<\/head>\s*/i, '')
    .replace(/<body[^>]*>\s*/i, '')
    .replace(/<\/body>\s*/i, '')
    .replace(/<\/html>\s*/i, '');
}

function main(argv) {
  const html = build();
  const i = argv.indexOf('--artifact');
  if (i !== -1) {
    const out = argv[i + 1];
    if (!out) throw new Error('--artifact necesita la ruta de salida');
    fs.writeFileSync(out, toArtifactFragment(html));
    console.log('Fragmento para Artifact escrito en ' + out);
    return 0;
  }
  if (argv.indexOf('--check') !== -1) {
    const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
    if (current !== html) {
      console.error('studio/agent-studio.html está desactualizado. Corré: node scripts/build-studio.js');
      return 1;
    }
    console.log('agent-studio.html está al día.');
    return 0;
  }
  fs.writeFileSync(OUT, html);
  console.log('Escrito ' + path.relative(root, OUT) + ' (' + Math.round(html.length / 1024) + ' KB)');
  return 0;
}

if (require.main === module) process.exit(main(process.argv.slice(2)));

module.exports = { build: build, toArtifactFragment: toArtifactFragment };
