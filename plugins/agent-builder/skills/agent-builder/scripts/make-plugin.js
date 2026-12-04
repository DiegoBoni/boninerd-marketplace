#!/usr/bin/env node
/*
 * make-plugin.js — empaqueta un agente como plugin (.zip) para Cowork y Claude Code.
 *
 *   node make-plugin.js <agente.md> [--name <plugin>] [--display "Nombre visible"] [--author "Nombre"]
 *                       [--no-command] [--out <archivo.zip>]
 *
 *   • Cowork: Personalizar → Plugins → Agregar → Subir plugin, y elegí el .zip.
 *   • Claude Code: descomprimilo y corré  claude --plugin-dir <carpeta>  (o publicalo en un marketplace).
 *   • --no-command  no incluye /<plugin>:principal (el comando que lo pone como asistente principal).
 *   • Para que sea SIEMPRE el principal en Claude Code: claude --agent <plugin>:<agente>, o "agent" en tu .claude/settings.json
 *     (Claude Code marca en desuso que el propio plugin lo fije).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('./agent-spec.js');

function main(argv) {
  const flag = (n) => argv.indexOf(n) !== -1;
  const value = (n) => { const i = argv.indexOf(n); return i === -1 ? undefined : argv[i + 1]; };
  const file = argv.find((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--') && !['--no-command'].includes(argv[i - 1])));
  if (!file || !fs.existsSync(file)) { console.error('Uso: node make-plugin.js <agente.md> [--name x] [--no-command] [--out x.zip]'); return 2; }
  const parsed = S.parseAgentFile(fs.readFileSync(file, 'utf8'));
  if (!parsed.frontmatter || !parsed.frontmatter.name) { console.error('El archivo no tiene un agente válido (falta name).'); return 2; }
  const res = S.pluginFiles(parsed, {
    pluginName: value('--name'), displayName: value('--display'),
    author: value('--author') ? { name: value('--author') } : null,
    command: !flag('--no-command')
  });
  if (res.issues.length) { console.error('Nombre del plugin: ' + res.issues.join(' ')); return 2; }
  const out = path.resolve(value('--out') || (JSON.parse(res.files['.claude-plugin/plugin.json']).name + '.zip'));
  fs.writeFileSync(out, Buffer.from(S.zipFiles(res.files)));
  console.log('Plugin listo: ' + out);
  Object.keys(res.files).forEach((f) => console.log('  · ' + f));
  if (res.dropped.length) console.log('Se sacaron (los plugins los ignoran): ' + res.dropped.join(', '));
  console.log('Usarlo como subagente: @agent-' + res.agentRef + (res.files['commands/principal.md'] ? '  ·  como asistente principal: ' + res.commandRef : ''));
  console.log('Siempre como principal en Claude Code: claude --agent ' + res.agentRef + '  (o "agent": "' + res.agentRef + '" en .claude/settings.json)');
  return 0;
}
if (require.main === module) process.exit(main(process.argv.slice(2)));
module.exports = { main };
