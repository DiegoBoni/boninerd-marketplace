#!/usr/bin/env node
/*
 * open-studio.js — genera una copia del estudio visual con TUS datos ya cargados y (opcional) la abre.
 *
 *   node open-studio.js [--agent <archivo.md>] [--out <archivo.html>] [--open] [--no-mcp] [--no-agents] [--no-skills] [--with-cli] [--cwd <carpeta>]
 *
 *   • Trae tus servidores MCP (nombre, tipo y origen; sin secretos) para elegirlos con un click. Ver list-mcp.js.
 *   • Trae tus agentes (~/.claude/agents y .claude/agents) para verlos y editarlos en "Mis agentes". Ver list-agents.js.
 *   • Trae tus skills (~/.claude/skills, las de tu cuenta, las del proyecto y las de plugins) para elegir cuáles trae precargadas un agente. Ver list-skills.js.
 *   • --agent carga un agente existente para editarlo en pantalla.
 *   • --out por defecto: <carpeta temporal>/agent-builder/agent-studio.html. Esa copia queda fuera de la skill.
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { collect } = require('./list-mcp.js');
const listAgents = require('./list-agents.js');
const listSkills = require('./list-skills.js');

const STUDIO = path.join(__dirname, '..', 'studio', 'agent-studio.html');
const ANCHOR = '<noscript>Este taller necesita JavaScript.</noscript>';

/** JSON seguro para ir dentro de un <script>: "<" se escapa para que nada cierre la etiqueta. */
function jsonForScript(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

function buildCopy(opts) {
  let html = fs.readFileSync(STUDIO, 'utf8');
  if (html.indexOf(ANCHOR) === -1) throw new Error('No encuentro el punto de inserción en agent-studio.html. ¿Corriste node scripts/build-studio.js?');
  let extra = '';
  if (!opts.noMcp) {
    const inv = collect({ cwd: opts.cwd, withCli: opts.withCli });
    extra += '\n<script type="application/json" id="mcp-inventory">' + jsonForScript(inv) + '</script>';
  }
  if (!opts.noAgents) {
    const agents = listAgents.collect({ cwd: opts.cwd, home: opts.home });
    extra += '\n<script type="application/json" id="agents-inventory">' + jsonForScript(agents) + '</script>';
  }
  if (!opts.noSkills) {
    const skills = listSkills.collect({ cwd: opts.cwd, home: opts.home });
    extra += '\n<script type="application/json" id="skills-inventory">' + jsonForScript(skills) + '</script>';
  }
  if (opts.agentFile) {
    extra += '\n<script type="application/json" id="agent-initial">' + jsonForScript(fs.readFileSync(opts.agentFile, 'utf8')) + '</script>';
  }
  html = html.replace(ANCHOR, function () { return ANCHOR + extra; });
  return html;
}

function openFile(file) {
  const cmd = process.platform === 'darwin' ? ['open', [file]] : (process.platform === 'win32' ? ['cmd', ['/c', 'start', '', file]] : ['xdg-open', [file]]);
  try {
    const child = spawn(cmd[0], cmd[1], { detached: true, stdio: 'ignore' });
    child.on('error', function () { /* sin navegador disponible: la ruta ya se imprimió */ });
    child.unref();
    return true;
  } catch (e) { return false; }
}

function main(argv) {
  const flag = function (name) { return argv.indexOf(name) !== -1; };
  const value = function (name) { const i = argv.indexOf(name); return i === -1 ? undefined : argv[i + 1]; };
  const out = path.resolve(value('--out') || path.join(os.tmpdir(), 'agent-builder', 'agent-studio.html'));
  const agentFile = value('--agent');
  if (agentFile && !fs.existsSync(agentFile)) { console.error('No existe: ' + agentFile); return 2; }

  const html = buildCopy({ noMcp: flag('--no-mcp'), noAgents: flag('--no-agents'), noSkills: flag('--no-skills'), withCli: flag('--with-cli'), cwd: value('--cwd'), agentFile: agentFile });
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  console.log('Estudio listo: ' + out);
  if (flag('--open')) console.log(openFile(out) ? 'Abriendo en el navegador…' : 'No pude abrirlo solo: abrilo con doble click.');
  else console.log('Abrilo con doble click (o agregá --open).');
  return 0;
}

if (require.main === module) process.exit(main(process.argv.slice(2)));

module.exports = { buildCopy: buildCopy, jsonForScript: jsonForScript };
