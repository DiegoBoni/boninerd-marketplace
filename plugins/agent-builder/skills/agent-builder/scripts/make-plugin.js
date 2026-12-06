#!/usr/bin/env node
/*
 * make-plugin.js — empaqueta un agente como plugin (.zip o .plugin) para Cowork y Claude Code.
 *
 *   node make-plugin.js <agente.md> [--name <plugin>] [--display "Nombre visible"] [--author "Nombre"]
 *                       [--no-command] [--cowork] [--out <archivo o carpeta>]
 *
 *   • --cowork  arma <plugin>.plugin: dejalo en la carpeta de salida (outputs) de una sesión de Cowork y el chat
 *     muestra el plugin con el botón para instalarlo. Ej.: --cowork --out <carpeta outputs>
 *   • --out     archivo, o carpeta donde dejarlo (se arma primero en una carpeta temporal y después se copia).
 *   • Cowork a mano: Personalizar → Plugins → Agregar → Subir plugin, y elegí el .zip.
 *   • Claude Code: descomprimilo y corré  claude --plugin-dir <carpeta>  (o publicalo en un marketplace).
 *   • --no-command  no incluye /<plugin>:principal (el comando que lo pone como asistente principal).
 *   • Para que sea SIEMPRE el principal en Claude Code: claude --agent <plugin>:<agente>, o "agent" en tu .claude/settings.json
 *     (Claude Code marca en desuso que el propio plugin lo fije).
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const S = require('./agent-spec.js');

/**
 * Escribe el zip del plugin. out: archivo, carpeta (adentro va fileName) o nada (carpeta actual).
 * Primero en una carpeta temporal y después se copia: escribir directo en la carpeta de salida de Cowork puede fallar.
 */
function writeArchive(files, fileName, out) {
  let dest = path.resolve(out || fileName);
  try { if (fs.statSync(dest).isDirectory()) dest = path.join(dest, fileName); } catch (e) { /* no existe: es el archivo */ }
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'make-plugin-'));
  const tmp = path.join(tmpDir, fileName);
  fs.writeFileSync(tmp, Buffer.from(S.zipFiles(files)));
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(tmp, dest);
  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (e) { /* */ }
  return dest;
}

function main(argv) {
  const flag = (n) => argv.indexOf(n) !== -1;
  const value = (n) => { const i = argv.indexOf(n); return i === -1 ? undefined : argv[i + 1]; };
  const file = argv.find((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--') && !['--no-command', '--cowork'].includes(argv[i - 1])));
  if (!file || !fs.existsSync(file)) { console.error('Uso: node make-plugin.js <agente.md> [--name x] [--no-command] [--cowork] [--out archivo|carpeta]'); return 2; }
  const parsed = S.parseAgentFile(fs.readFileSync(file, 'utf8'));
  if (!parsed.frontmatter || !parsed.frontmatter.name) { console.error('El archivo no tiene un agente válido (falta name).'); return 2; }
  const res = S.pluginFiles(parsed, {
    pluginName: value('--name'), displayName: value('--display'),
    author: value('--author') ? { name: value('--author') } : null,
    command: !flag('--no-command')
  });
  if (res.issues.length) { console.error('Nombre del plugin: ' + res.issues.join(' ')); return 2; }
  const cowork = flag('--cowork');
  const out = writeArchive(res.files, JSON.parse(res.files['.claude-plugin/plugin.json']).name + (cowork ? '.plugin' : '.zip'), value('--out'));
  console.log('Plugin listo: ' + out);
  if (cowork) console.log('En Cowork: si este archivo quedó en la carpeta de salida (outputs), el chat lo muestra con el botón para instalarlo.');
  Object.keys(res.files).forEach((f) => console.log('  · ' + f));
  if (res.dropped.length) console.log('Se sacaron (los plugins los ignoran): ' + res.dropped.join(', '));
  console.log('Usarlo como subagente: @agent-' + res.agentRef + (res.files['commands/principal.md'] ? '  ·  como asistente principal: ' + res.commandRef : ''));
  console.log('Siempre como principal en Claude Code: claude --agent ' + res.agentRef + '  (o "agent": "' + res.agentRef + '" en .claude/settings.json)');
  return 0;
}
if (require.main === module) process.exit(main(process.argv.slice(2)));
module.exports = { main, writeArchive };
