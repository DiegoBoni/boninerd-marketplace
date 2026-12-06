#!/usr/bin/env node
/*
 * list-skills.js — lista las skills que ya tenés para poder elegir cuáles trae precargadas un agente:
 * las tuyas (~/.claude/skills y las sincronizadas desde tu cuenta), las del proyecto (.claude/skills) y las
 * que vienen dentro de plugins instalados o sincronizados.
 *
 *   node list-skills.js [--json] [--cwd <carpeta>] [--no-plugins]
 *
 *   Por cada skill: nombre, de dónde viene, descripción y si se puede precargar (las que tienen
 *   disable-model-invocation: true no: se precargan del mismo conjunto que Claude puede invocar solo).
 *   `ref` es el nombre que va en el campo `skills` del agente (las de plugins: <plugin>:<skill>).
 *
 * Solo lectura; no se incluyen rutas de tu máquina en el JSON. Sin dependencias: solo Node >= 18.
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const AgentSpec = require('./agent-spec.js');
const { pluginDirs, pluginName } = require('./list-agents.js');

const MAX_BYTES = 256 * 1024;

function readFrontmatter(text) {
  let fm = null;
  try { fm = AgentSpec.parseAgentFile(text).frontmatter; } catch (e) { fm = null; }
  if (fm && fm.name) return fm;
  // respaldo: renglones sueltos "clave: valor" del encabezado (algunas skills usan YAML que el lector propio no entiende)
  const head = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  const out = {};
  if (head) head[1].split(/\r?\n/).forEach(function (l) {
    const m = /^([A-Za-z-]+):\s*(.*)$/.exec(l);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
  });
  return out;
}

function skillsIn(dir, scope, extra) {
  let names;
  try { names = fs.readdirSync(dir); } catch (e) { return []; }
  const out = [];
  names.sort().forEach(function (n) {
    if (n === 'synced' || n.charAt(0) === '.') return;
    const file = path.join(dir, n, 'SKILL.md');
    let st;
    try { st = fs.statSync(file); } catch (e) { return; }
    if (!st.isFile() || st.size > MAX_BYTES) return;
    const fm = readFrontmatter(fs.readFileSync(file, 'utf8'));
    const name = String(fm.name || n).trim();
    const blocked = fm['disable-model-invocation'] === true || String(fm['disable-model-invocation']).toLowerCase() === 'true';
    const e = Object.assign({ name: name, ref: name, scope: scope, description: String(fm.description || '').replace(/\s+/g, ' ').trim().slice(0, 300), preloadable: !blocked, mtime: st.mtimeMs }, extra || {});
    if (extra && extra.plugin) e.ref = extra.plugin + ':' + name;
    out.push(e);
  });
  return out;
}

function collect(opts) {
  opts = opts || {};
  const home = opts.home || os.homedir();
  const cwd = path.resolve(opts.cwd || process.cwd());
  const found = [];
  const userDir = path.join(home, '.claude', 'skills');
  skillsIn(userDir, 'user').forEach(function (s) { found.push(s); });
  try {
    fs.readdirSync(path.join(userDir, 'synced')).forEach(function (acct) {
      skillsIn(path.join(userDir, 'synced', acct), 'user', { synced: true }).forEach(function (s) { found.push(s); });
    });
  } catch (e) { /* sin skills sincronizadas */ }
  if (cwd !== path.resolve(home)) skillsIn(path.join(cwd, '.claude', 'skills'), 'project').forEach(function (s) { found.push(s); });
  if (!opts.noPlugins) {
    pluginDirs(home).forEach(function (pd) {
      skillsIn(path.join(pd.dir, 'skills'), 'plugin', { plugin: pluginName(pd.dir) }).forEach(function (s) { found.push(s); });
    });
  }
  // sin repetir: el mismo nombre (y plugin) aparece una vez; gana el archivo más nuevo
  const best = {};
  found.forEach(function (s) {
    const key = s.scope + '|' + (s.plugin || '') + '|' + s.name;
    if (!best[key] || best[key].mtime < s.mtime) best[key] = s;
  });
  const order = { user: 0, project: 1, plugin: 2 };
  const skills = Object.keys(best).map(function (k) { const s = best[k]; delete s.mtime; return s; })
    .sort(function (a, b) { return (order[a.scope] - order[b.scope]) || (a.plugin || '').localeCompare(b.plugin || '') || a.name.localeCompare(b.name); });
  return { generatedAt: new Date().toISOString(), skills: skills };
}

const SCOPE_TXT = { user: 'mía', project: 'proyecto', plugin: 'plugin' };

function main(argv) {
  const value = function (n) { const i = argv.indexOf(n); return i === -1 ? undefined : argv[i + 1]; };
  const result = collect({ cwd: value('--cwd'), noPlugins: argv.indexOf('--no-plugins') !== -1 });
  if (argv.indexOf('--json') !== -1) { console.log(JSON.stringify(result, null, 2)); return 0; }
  if (!result.skills.length) { console.log('No encontré skills en ~/.claude/skills ni en .claude/skills de esta carpeta.'); return 0; }
  result.skills.forEach(function (s) {
    console.log('• ' + s.ref + '  [' + SCOPE_TXT[s.scope] + (s.preloadable ? '' : ' · no se puede precargar') + ']  ' + (s.description.length > 90 ? s.description.slice(0, 89) + '…' : s.description));
  });
  console.log('\n' + result.skills.length + ' skill(s).');
  return 0;
}

if (require.main === module) process.exit(main(process.argv.slice(2)));

module.exports = { collect: collect };
