#!/usr/bin/env node
/*
 * make-artifact.js — deja la Fábrica de agentes lista para publicar como artefacto de Claude,
 * con los conectores del usuario ya cargados (solo nombres; nunca claves, URLs ni tokens).
 *
 *   node make-artifact.js --out <carpeta/index.html> [--connectors "claude.ai Gmail, claude.ai Google Drive"] [--no-local] [--no-agents] [--no-skills] [--cwd <carpeta>]
 *
 *   --connectors   nombres de conectores de la sesión (separados por coma), p. ej. los de claude.ai.
 *   --no-local     no leer los servidores MCP configurados en esta máquina (list-mcp.js).
 *   --no-agents    no cargar "Mis agentes" (~/.claude/agents y .claude/agents de --cwd). Por defecto se cargan
 *                  sin rutas absolutas, y los que parecen tener claves van sin contenido (list-agents.js --redact).
 *   --no-skills    no cargar la lista de skills para elegirlas en el agente (nombre y descripción; sin rutas). Por defecto se carga (list-skills.js).
 *
 * Después: publicar <out> con la herramienta de artefactos, título "Fábrica de agentes",
 * y declarar las capacidades { downloads: {}, sample: {}, dictation: {}, comments: {} }.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('./agent-spec.js');
const { build } = require('./build-studio.js');
const { jsonForScript } = require('./open-studio.js');

const ANCHOR = '<noscript>Este taller necesita JavaScript.</noscript>';
const CAPABILITIES = { downloads: {}, sample: {}, dictation: {}, comments: {} };

function inventoryFrom(names, useLocal) {
  const servers = [];
  const seen = {};
  const add = (srv) => { if (!srv || !srv.name || seen[srv.name]) return; seen[srv.name] = true; servers.push(srv); };
  if (names.length) {
    const txt = names.map((n) => n + ': https://x - ✓ Connected').join('\n');
    S.parseMcpInventory(txt).servers.forEach((s) => add(Object.assign({ source: /^claude\.ai /.test(s.name) ? 'claude.ai' : 'sesión' }, s)));
  }
  if (useLocal) {
    try { (require('./list-mcp.js').collect({}).servers || []).forEach(add); } catch (e) { /* sin configuración local */ }
  }
  return { generatedAt: new Date().toISOString(), servers: servers };
}

function main(argv) {
  const value = (n) => { const i = argv.indexOf(n); return i === -1 ? undefined : argv[i + 1]; };
  const out = value('--out');
  if (!out) { console.error('Uso: node make-artifact.js --out <carpeta/index.html> [--connectors "a, b"] [--no-local]'); return 2; }
  const names = (value('--connectors') || '').split(',').map((s) => s.trim()).filter(Boolean);
  const inv = inventoryFrom(names, argv.indexOf('--no-local') === -1);
  let extra = '\n<script type="application/json" id="mcp-inventory">' + jsonForScript(inv) + '</script>';
  let agents = null;
  if (argv.indexOf('--no-agents') === -1) {
    agents = require('./list-agents.js').collect({ cwd: value('--cwd'), home: value('--home'), redact: true });
    extra += '\n<script type="application/json" id="agents-inventory">' + jsonForScript(agents) + '</script>';
  }
  let skills = null;
  if (argv.indexOf('--no-skills') === -1) {
    skills = require('./list-skills.js').collect({ cwd: value('--cwd'), home: value('--home') });
    extra += '\n<script type="application/json" id="skills-inventory">' + jsonForScript(skills) + '</script>';
  }
  let html = build();
  if (html.indexOf(ANCHOR) === -1) throw new Error('No encontré dónde cargar los conectores en la página.');
  html = html.replace(ANCHOR, () => ANCHOR + extra);
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, html);
  console.log('Fábrica de agentes lista: ' + path.resolve(out) + ' (' + Math.round(html.length / 1024) + ' KB, ' + inv.servers.length + ' conectores' + (agents ? ', ' + agents.agents.length + ' agentes' : '') + (skills ? ', ' + skills.skills.length + ' skills' : '') + ')');
  console.log('Publicala con título "Fábrica de agentes" y capacidades ' + JSON.stringify(CAPABILITIES));
  return 0;
}
if (require.main === module) process.exit(main(process.argv.slice(2)));
module.exports = { main, CAPABILITIES };
