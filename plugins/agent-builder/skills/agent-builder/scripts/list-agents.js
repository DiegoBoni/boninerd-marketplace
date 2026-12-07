#!/usr/bin/env node
/*
 * list-agents.js — lista los subagentes que ya tenés: los tuyos (~/.claude/agents), los del proyecto (.claude/agents)
 * y los que vienen dentro de plugins instalados o sincronizados desde tu cuenta. Los de plugins que subiste vos
 * ("My Uploads") se marcan `uploaded`: se editan rearmando el plugin (update-plugin.js). Los demás, solo para ver o
 * copiar: el plugin los pisa cuando se actualiza.
 *
 *   node list-agents.js [--json] [--cwd <carpeta>] [--redact] [--no-plugins]
 *
 *   Por cada agente: nombre, dónde está, nivel de poder (Podado / Moderado / Superagente / Personalizado),
 *   riesgo y cuántos errores o avisos tiene según el validador.
 *   --json    salida para el estudio (incluye el contenido de cada archivo, para poder editarlo).
 *   --redact  no incluye el contenido de los agentes que parecen tener claves (conectores con env/headers,
 *             tokens). Usalo cuando la página va a salir de esta máquina (artefacto).
 *
 * Solo lectura. Sin dependencias: solo Node >= 18.
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const AgentSpec = require('./agent-spec.js');

const MAX_BYTES = 512 * 1024;

function readDir(dir, scope, display, opts) {
  let names;
  try { names = fs.readdirSync(dir); } catch (e) { return []; }
  return names.filter(function (n) { return /\.md$/i.test(n); }).sort().map(function (file) {
    const abs = path.join(dir, file);
    let stat;
    try { stat = fs.statSync(abs); } catch (e) { return null; }
    if (!stat.isFile()) return null;
    const meta = { scope: scope, file: file, path: display + '/' + file };
    if (!opts.redact) meta.abs = abs;
    if (stat.size > MAX_BYTES) return Object.assign({ name: file.replace(/\.md$/i, ''), broken: true, problem: 'El archivo es demasiado grande para abrirlo en el estudio.' }, meta);
    return AgentSpec.agentEntry(fs.readFileSync(abs, 'utf8'), meta, { redact: opts.redact });
  }).filter(Boolean);
}

/**
 * Carpetas de plugins: las instaladas (installed_plugins.json) y las sincronizadas desde claude.ai (mejor esfuerzo).
 * Devuelve [{ dir, uploaded, marketplace }]: uploaded = lo subió el usuario a su cuenta ("My Uploads").
 */
function pluginDirs(home) {
  const base = path.join(home, '.claude', 'plugins');
  const dirs = [];
  try {
    const inst = JSON.parse(fs.readFileSync(path.join(base, 'installed_plugins.json'), 'utf8'));
    Object.keys(inst.plugins || {}).forEach(function (k) {
      [].concat(inst.plugins[k] || []).forEach(function (e) { if (e && e.installPath) dirs.push({ dir: e.installPath, uploaded: false, marketplace: k.split('@')[1] || '' }); });
    });
  } catch (e) { /* sin plugins instalados */ }
  try {
    fs.readdirSync(path.join(base, 'synced')).forEach(function (acct) {
      const d = path.join(base, 'synced', acct);
      try {
        fs.readdirSync(d).forEach(function (p) {
          const full = path.join(d, p);
          try { if (!fs.statSync(full).isDirectory()) return; } catch (e) { return; }
          let meta = {};
          try { meta = JSON.parse(fs.readFileSync(full + '.meta.json', 'utf8')); } catch (e) { /* sin ficha */ }
          dirs.push({ dir: full, uploaded: meta.marketplace_kind === 'account_uploads', marketplace: meta.marketplace_name || '' });
        });
      } catch (e) { /* */ }
    });
  } catch (e) { /* sin plugins sincronizados */ }
  coworkRoots(home).forEach(function (root) { coworkPlugins(root).forEach(function (p) { dirs.push(p); }); });
  return dirs;
}

/**
 * Cowork guarda los plugins de la cuenta aparte de ~/.claude/plugins: en una carpeta "rpm" (en la máquina) o
 * ".remote-plugins" (dentro de la sesión de Cowork), con un manifest.json y una subcarpeta por plugin.
 */
function coworkRoots(home) {
  const roots = [];
  // Si esta misma skill corre desde un plugin de Cowork, sus vecinos son los demás plugins de la cuenta.
  const sibling = path.resolve(__dirname, '..', '..', '..', '..');
  if (/^(rpm|\.remote-plugins)$/.test(path.basename(sibling))) roots.push(sibling);
  const bases = [path.join(home, 'Library', 'Application Support', 'Claude'), path.join(home, 'AppData', 'Roaming', 'Claude'), path.join(home, '.config', 'Claude')];
  const ls = function (d) { try { return fs.readdirSync(d); } catch (e) { return []; } };
  bases.forEach(function (base) {
    const sessions = path.join(base, 'local-agent-mode-sessions');
    ls(sessions).forEach(function (a) { ls(path.join(sessions, a)).forEach(function (b) {
      const rpm = path.join(sessions, a, b, 'rpm');
      if (fs.existsSync(path.join(rpm, 'manifest.json'))) roots.push(rpm);
    }); });
  });
  return roots.filter(function (r, i) { return roots.indexOf(r) === i; });
}

/** Plugins de una carpeta de Cowork. Sin manifest.json no se sabe quién los subió: quedan para ver o copiar. */
function coworkPlugins(root) {
  const meta = {};
  try {
    JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8')).plugins.forEach(function (p) { if (p && p.id) meta[p.id] = p; });
  } catch (e) { /* sin ficha */ }
  let names;
  try { names = fs.readdirSync(root); } catch (e) { return []; }
  return names.filter(function (n) { return fs.existsSync(path.join(root, n, '.claude-plugin', 'plugin.json')); }).map(function (n) {
    const m = meta[n] || {};
    return { dir: path.join(root, n), uploaded: m.marketplaceKind === 'account_uploads', marketplace: m.marketplaceName || '' };
  });
}

function pluginName(dir) {
  try { const n = JSON.parse(fs.readFileSync(path.join(dir, '.claude-plugin', 'plugin.json'), 'utf8')).name; if (n) return String(n); } catch (e) { /* */ }
  return path.basename(dir).replace(/~g\d+$/, '');
}

/** Agentes de plugins, sin repetir: si el mismo plugin aparece varias veces, queda el archivo más nuevo. */
function pluginAgents(home, opts) {
  const best = {};
  pluginDirs(home).forEach(function (pd) {
    const dir = pd.dir;
    const agentsDir = path.join(dir, 'agents');
    let files;
    try { files = fs.readdirSync(agentsDir).filter(function (n) { return /\.md$/i.test(n); }); } catch (e) { return; }
    const plugin = pluginName(dir);
    files.forEach(function (file) {
      const abs = path.join(agentsDir, file);
      let mtime = 0;
      try { mtime = fs.statSync(abs).mtimeMs; } catch (e) { return; }
      const key = plugin + '/' + file;
      if (!best[key] || best[key].mtime < mtime) best[key] = { plugin: plugin, file: file, abs: abs, mtime: mtime, uploaded: pd.uploaded };
    });
  });
  return Object.keys(best).sort().map(function (k) {
    const b = best[k];
    let text;
    try { text = fs.readFileSync(b.abs, 'utf8'); } catch (e) { return null; }
    if (text.length > MAX_BYTES) return null;
    const meta = { scope: 'plugin', file: b.file, path: 'plugin ' + b.plugin + ' · agents/' + b.file };
    if (!opts.redact) meta.abs = b.abs;
    const e = AgentSpec.agentEntry(text, meta, { redact: opts.redact });
    e.plugin = b.plugin;
    // Los de un plugin subido por el usuario se editan rearmando el plugin; el resto, solo ver o copiar.
    if (b.uploaded) e.uploaded = true; else e.readonly = true;
    return e;
  }).filter(Boolean);
}

function collect(opts) {
  opts = opts || {};
  const home = opts.home || os.homedir();
  const cwd = path.resolve(opts.cwd || process.cwd());
  const agents = readDir(path.join(home, '.claude', 'agents'), 'user', '~/.claude/agents', opts);
  // Si la carpeta de trabajo ES el usuario, no listar dos veces lo mismo.
  if (path.resolve(cwd) !== path.resolve(home)) {
    readDir(path.join(cwd, '.claude', 'agents'), 'project', opts.redact ? '.claude/agents' : path.join(cwd, '.claude', 'agents'), opts).forEach(function (a) { agents.push(a); });
  }
  if (!opts.noPlugins) pluginAgents(home, opts).forEach(function (a) { agents.push(a); });
  const out = { generatedAt: new Date().toISOString(), agents: agents };
  if (!opts.redact) out.project = cwd;
  return out;
}

const SCOPE_TXT = { user: 'mío', project: 'proyecto', plugin: 'plugin', uploaded: 'plugin subido por vos' };
const POWER_TXT = { podado: '🌱 Podado', moderado: '⚖️ Moderado', superagente: '⚡ Superagente', personalizado: '🛠 Personalizado' };

function main(argv) {
  const value = function (n) { const i = argv.indexOf(n); return i === -1 ? undefined : argv[i + 1]; };
  const result = collect({ cwd: value('--cwd'), redact: argv.indexOf('--redact') !== -1, noPlugins: argv.indexOf('--no-plugins') !== -1 });
  if (argv.indexOf('--json') !== -1) { console.log(JSON.stringify(result, null, 2)); return 0; }
  if (!result.agents.length) {
    console.log('No encontré agentes en ~/.claude/agents ni en .claude/agents de esta carpeta.');
    return 0;
  }
  result.agents.forEach(function (a) {
    if (a.broken) { console.log('✕ ' + a.name + '  [' + SCOPE_TXT[a.scope] + ']  ' + a.path + '\n    ' + a.problem); return; }
    const issues = [a.errors ? a.errors + ' error(es)' : '', a.warnings ? a.warnings + ' aviso(s)' : ''].filter(Boolean).join(', ');
    console.log('• ' + (a.plugin ? a.plugin + ':' : '') + a.name + '  [' + SCOPE_TXT[a.uploaded ? 'uploaded' : a.scope] + ' · ' + POWER_TXT[a.power] + ' · riesgo ' + AgentSpec.RISK_LABEL[a.risk].toLowerCase() + (issues ? ' · ' + issues : '') + ']  ' + a.path);
  });
  console.log('\n' + result.agents.length + ' agente(s). Para editarlos en el estudio: node open-studio.js --open');
  return 0;
}

if (require.main === module) process.exit(main(process.argv.slice(2)));

module.exports = { collect: collect, pluginDirs: pluginDirs, pluginName: pluginName };
