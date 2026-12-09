#!/usr/bin/env node
/*
 * update-plugin.js — guarda los cambios de un agente que vive dentro de un plugin, rearmando el plugin COMPLETO
 * (con sus otras skills, agentes y archivos) y cambiando solo ese agente. Sirve para los plugins que subiste a tu
 * cuenta ("My Uploads"): el archivo sincronizado en esta compu se pisa en la próxima sincronización, así que el
 * cambio se guarda instalando el plugin actualizado encima del actual.
 *
 *   node update-plugin.js <plugin o carpeta> --agent <archivo.md> --from <agente editado.md>
 *                         [--cowork] [--out <archivo o carpeta>] [--version X.Y.Z] [--home <carpeta>]
 *
 *   <plugin o carpeta>  el nombre del plugin (se busca en los instalados y sincronizados) o su carpeta.
 *   --agent             el archivo del agente dentro de agents/ (ej. zucky.md).
 *   --from              la versión nueva del agente (el .md que armaste o editaste en la Fábrica).
 *   --cowork            arma <plugin>.plugin: en la carpeta de salida de Cowork, el chat lo muestra con el botón
 *                       para instalarlo encima. Sin --cowork arma <plugin>.zip para subirlo en Personalizar → Plugins.
 *   --version           versión nueva del plugin. Por defecto sube el último número (1.0.0 → 1.0.1).
 *
 * No modifica nada instalado: solo escribe el archivo de salida. Sin dependencias: solo Node >= 18.
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const S = require('./agent-spec.js');
const { pluginDirs, pluginName } = require('./list-agents.js');
const { writeArchive } = require('./make-plugin.js');

const SKIP = /^(\.in_use|\.git|\.DS_Store|node_modules)$/;
const MAX_BYTES = 30 * 1024 * 1024;

/** Busca la carpeta del plugin: una ruta, o el nombre entre los instalados/sincronizados (gana el más nuevo). */
function resolvePlugin(arg, home, agentFile) {
  if (arg && fs.existsSync(path.join(arg, '.claude-plugin', 'plugin.json'))) return { dir: path.resolve(arg), uploaded: null };
  const found = pluginDirs(home).filter(function (p) { return pluginName(p.dir) === arg && fs.existsSync(path.join(p.dir, '.claude-plugin', 'plugin.json')); });
  // Puede estar varias veces (generaciones ~gN, otra cuenta): primero las que tienen ese agente, después la más nueva.
  const has = function (p) { return agentFile && fs.existsSync(path.join(p.dir, 'agents', agentFile)) ? 1 : 0; };
  found.sort(function (a, b) { return (has(b) - has(a)) || (mtime(b.dir) - mtime(a.dir)); });
  return found[0] || null;
}
function mtime(dir) { try { return fs.statSync(path.join(dir, '.claude-plugin', 'plugin.json')).mtimeMs; } catch (e) { return 0; } }

/** Todos los archivos del plugin como { 'ruta/relativa': Buffer }, sin carpetas de uso interno. */
function readTree(root) {
  const files = {}; let total = 0;
  (function walk(dir, rel) {
    fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
      if (SKIP.test(e.name)) return;
      const abs = path.join(dir, e.name), r = rel ? rel + '/' + e.name : e.name;
      if (e.isDirectory()) walk(abs, r);
      else if (e.isFile()) { const b = fs.readFileSync(abs); total += b.length; files[r] = b; }
    });
  })(root, '');
  if (total > MAX_BYTES) throw new Error('El plugin pesa más de 30 MB: rearmalo a mano.');
  return files;
}

function bump(v) {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(v || ''));
  return m ? m[1] + '.' + m[2] + '.' + (Number(m[3]) + 1) : '1.0.0';
}

/** Rearma el plugin con el agente nuevo. Devuelve { files, name, version, previous, ignored }. */
function rebuild(pluginDir, agentFile, agentText, opts) {
  opts = opts || {};
  const files = readTree(pluginDir);
  const key = 'agents/' + agentFile;
  if (!files[key]) {
    const list = Object.keys(files).filter(function (f) { return /^agents\/[^/]+\.md$/i.test(f); }).map(function (f) { return f.slice(7); });
    throw new Error('El plugin no tiene agents/' + agentFile + '. Tiene: ' + (list.join(', ') || 'ningún agente') + '.');
  }
  const parsed = S.parseAgentFile(agentText);
  if (!parsed.frontmatter || !parsed.frontmatter.name) throw new Error('La versión nueva no es un agente válido (falta name).');
  const errs = S.validate(parsed, { scope: 'plugin' }).filter(function (d) { return d.level === 'error'; });
  if (errs.length) throw new Error('La versión nueva tiene errores: ' + errs.map(function (d) { return d.message; }).join(' · '));
  // Se escribe tal cual llegó: los campos que un plugin ignora quedan (no se tocan cosas que el usuario no cambió).
  const ignored = S.PLUGIN_IGNORED.filter(function (k) { return parsed.frontmatter[k] !== undefined; });
  files[key] = agentText.replace(/\r\n/g, '\n').replace(/\n*$/, '\n');
  const manifest = JSON.parse(files['.claude-plugin/plugin.json'].toString('utf8'));
  const previous = manifest.version;
  manifest.version = opts.version || bump(previous);
  files['.claude-plugin/plugin.json'] = JSON.stringify(manifest, null, 2) + '\n';
  // El comando que pone la conversación a trabajar como el agente lleva sus instrucciones adentro: se rearma con las nuevas.
  // Los plugins viejos lo tenían como /<plugin>:principal; ahora es /<plugin>:agente.
  const legacy = S.LEGACY_COMMAND_FILES.filter(function (f) { return files[f]; });
  let command = '';
  if (files[S.COMMAND_FILE] || legacy.length) {
    const fm = Object.assign({}, parsed.frontmatter);
    S.PLUGIN_IGNORED.forEach(function (k) { delete fm[k]; });
    legacy.forEach(function (f) { delete files[f]; });
    files[S.COMMAND_FILE] = S.principalCommand(fm, parsed.body);
    command = '/' + manifest.name + ':' + S.COMMAND_NAME;
  }
  return { files: files, name: manifest.name, version: manifest.version, previous: previous, ignored: ignored, command: command, renamedCommand: legacy.length > 0 };
}

function main(argv) {
  const flag = (n) => argv.indexOf(n) !== -1;
  const value = (n) => { const i = argv.indexOf(n); return i === -1 ? undefined : argv[i + 1]; };
  const target = argv.find((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--') && argv[i - 1] !== '--cowork'));
  const agentFile = value('--agent'), from = value('--from');
  if (!target || !agentFile || !from) {
    console.error('Uso: node update-plugin.js <plugin o carpeta> --agent <archivo.md> --from <agente editado.md> [--cowork] [--out x] [--version X.Y.Z]');
    return 2;
  }
  if (!fs.existsSync(from)) { console.error('No existe ' + from); return 2; }
  if (value('--version') && !/^\d+\.\d+\.\d+$/.test(value('--version'))) { console.error('La versión tiene que ser X.Y.Z'); return 2; }
  const plugin = resolvePlugin(target, value('--home') || os.homedir(), path.basename(agentFile));
  if (!plugin) { console.error('No encontré el plugin "' + target + '" entre los instalados ni los sincronizados. Pasá su carpeta.'); return 2; }
  let res;
  try { res = rebuild(plugin.dir, path.basename(agentFile), fs.readFileSync(from, 'utf8'), { version: value('--version') }); }
  catch (e) { console.error(e.message); return 2; }
  const cowork = flag('--cowork');
  const out = writeArchive(res.files, res.name + (cowork ? '.plugin' : '.zip'), value('--out'));
  console.log('Plugin actualizado: ' + out + '  (' + res.name + ' ' + (res.previous || '?') + ' → ' + res.version + ', ' + Object.keys(res.files).length + ' archivos)');
  if (res.renamedCommand) console.log('El comando para usarlo como asistente principal ahora es ' + res.command + ' (antes terminaba en :principal).');
  if (res.ignored.length) console.log('Ojo: dentro de un plugin no se aplican (quedan en el archivo igual): ' + res.ignored.join(', '));
  if (plugin.uploaded === false) console.log('Ojo: este plugin no lo subiste vos (viene de un marketplace). Si lo instalás, queda como una copia tuya aparte y no se actualiza con el original.');
  console.log(cowork
    ? 'En Cowork: si quedó en la carpeta de salida, el chat lo muestra con el botón para instalarlo encima del actual.'
    : 'Subilo en Personalizar → Plugins → Agregar → Subir plugin: con el mismo nombre reemplaza al actual.');
  return 0;
}

if (require.main === module) process.exit(main(process.argv.slice(2)));
module.exports = { rebuild: rebuild, resolvePlugin: resolvePlugin, bump: bump };
