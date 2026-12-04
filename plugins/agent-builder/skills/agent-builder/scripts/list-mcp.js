#!/usr/bin/env node
/*
 * list-mcp.js — lista los servidores MCP que tenés configurados en Claude Code.
 *
 *   node list-mcp.js [--json] [--with-cli] [--cwd <carpeta>]
 *
 *   Lee (solo lectura):
 *     · <cwd>/.mcp.json                       → proyecto
 *     · ~/.claude.json                        → usuario + los "locales" de ese proyecto
 *     · managed-mcp.json de la organización   → si existe (rutas estándar de Linux, macOS y Windows)
 *   --with-cli  además corre `claude mcp list` (lento: prueba la conexión de cada servidor) para sumar
 *               los que resuelve Claude Code por su cuenta (plugins, conectores de claude.ai) y su estado.
 *
 * Privacidad: solo sale NOMBRE, TIPO y ORIGEN. Nunca env, headers, argumentos ni URLs (ahí viajan secretos).
 * Sin dependencias: solo Node >= 18.
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const AgentSpec = require('./agent-spec.js');

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return null; }
}

function managedPaths() {
  if (process.platform === 'darwin') return ['/Library/Application Support/ClaudeCode/managed-mcp.json'];
  if (process.platform === 'win32') return ['C:\\Program Files\\ClaudeCode\\managed-mcp.json'];
  return ['/etc/claude-code/managed-mcp.json'];
}

function collect(opts) {
  const cwd = path.resolve(opts.cwd || process.cwd());
  const found = [];
  const push = function (list, source) {
    list.forEach(function (s) { found.push(Object.assign({ source: source }, s)); });
  };

  const project = readJson(path.join(cwd, '.mcp.json'));
  if (project) push(AgentSpec.parseMcpInventory({ mcpServers: project.mcpServers || {} }).servers.map(function (s) { return Object.assign({}, s, { origin: 'proyecto' }); }), '.mcp.json');

  const user = readJson(path.join(os.homedir(), '.claude.json'));
  if (user) {
    const filtered = { mcpServers: user.mcpServers || {}, projects: {} };
    if (user.projects && user.projects[cwd]) filtered.projects[cwd] = user.projects[cwd];
    push(AgentSpec.parseMcpInventory(filtered).servers, '~/.claude.json');
  }

  managedPaths().forEach(function (file) {
    const managed = readJson(file);
    if (managed) push(AgentSpec.parseMcpInventory({ mcpServers: managed.mcpServers || managed }).servers.map(function (s) { return Object.assign({}, s, { origin: 'organización' }); }), 'managed-mcp.json');
  });

  if (opts.withCli) {
    const r = spawnSync('claude', ['mcp', 'list'], { encoding: 'utf8', timeout: 60000, cwd: cwd });
    if (r.error || r.status !== 0) {
      found.push({ name: '(no se pudo correr "claude mcp list")', origin: 'aviso', type: 'stdio', source: 'claude mcp list' });
    } else {
      push(AgentSpec.parseMcpInventory(r.stdout).servers, 'claude mcp list');
    }
  }

  // Un mismo servidor puede aparecer en varias fuentes: se queda el primero y se le suma el estado si lo hay.
  const byName = {};
  const servers = [];
  found.forEach(function (s) {
    const prev = byName[s.name];
    if (prev) { if (s.status && !prev.status) prev.status = s.status; return; }
    const entry = { name: s.name, origin: s.origin, type: s.type };
    if (s.status) entry.status = s.status;
    byName[s.name] = entry;
    servers.push(entry);
  });
  return { generatedAt: new Date().toISOString(), servers: servers };
}

function main(argv) {
  const opts = { withCli: argv.indexOf('--with-cli') !== -1 };
  const ci = argv.indexOf('--cwd');
  if (ci !== -1) opts.cwd = argv[ci + 1];
  const result = collect(opts);
  if (argv.indexOf('--json') !== -1) {
    console.log(JSON.stringify(result, null, 2));
    return 0;
  }
  if (!result.servers.length) {
    console.log('No encontré servidores MCP en .mcp.json ni en ~/.claude.json.');
    console.log('Si usás conectores de claude.ai o plugins, probá con --with-cli.');
    return 0;
  }
  result.servers.forEach(function (s) {
    console.log('• ' + s.name + '  [' + s.type + ' · ' + s.origin + (s.status ? ' · ' + s.status : '') + ']  →  ' + AgentSpec.mcpToolPattern(s.name));
  });
  console.log('\n' + result.servers.length + ' servidor(es). La columna de la derecha es el patrón para "tools" / "disallowedTools".');
  return 0;
}

if (require.main === module) process.exit(main(process.argv.slice(2)));

module.exports = { collect: collect };
