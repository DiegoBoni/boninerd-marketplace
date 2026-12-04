#!/usr/bin/env node
/*
 * validate-agent.js — valida archivos de subagentes de Claude Code contra la doc oficial.
 *
 * Uso:
 *   node validate-agent.js <archivo.md | carpeta> [--scope project|user|plugin|cli|managed] [--json] [--strict]
 *   node validate-agent.js <archivo.md> --card [--scope ...]     imprime la ficha de aprobación (riesgo, qué puede y qué no)
 *
 *   --scope   dónde vive el agente (afecta qué campos se ignoran). Por defecto: project.
 *   --json    salida en JSON (para que la lea otra herramienta).
 *   --strict  los warnings también hacen fallar (exit 1).
 *   --card    en vez de validar, imprime una ficha en markdown para que TI / Compliance apruebe el agente.
 *
 * Exit code: 0 = sin errores · 1 = hay errores (o warnings con --strict) · 2 = uso incorrecto.
 * Sin dependencias: solo Node >= 18.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const AgentSpec = require('./agent-spec.js');

function usage() {
  console.error('Uso: node validate-agent.js <archivo.md | carpeta> [--scope project|user|plugin|cli|managed] [--json] [--strict] | --card');
  process.exit(2);
}

function collectMarkdown(target) {
  const stat = fs.statSync(target);
  if (stat.isFile()) return [target];
  const found = [];
  (function walk(dir) {
    fs.readdirSync(dir, { withFileTypes: true }).forEach(function (entry) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && /\.md$/i.test(entry.name)) found.push(full);
    });
  })(target);
  return found.sort();
}

function run(argv) {
  const args = argv.slice(2);
  const flags = { json: false, strict: false, card: false, scope: 'project' };
  const targets = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--json') flags.json = true;
    else if (a === '--strict') flags.strict = true;
    else if (a === '--card') flags.card = true;
    else if (a === '--scope') flags.scope = args[++i];
    else if (a === '-h' || a === '--help') usage();
    else targets.push(a);
  }
  if (targets.length !== 1 || AgentSpec.SCOPES.indexOf(flags.scope) === -1) usage();

  const target = targets[0];
  if (!fs.existsSync(target)) {
    console.error('No existe: ' + target);
    process.exit(2);
  }

  if (flags.card) {
    if (!fs.statSync(target).isFile()) { console.error('--card necesita un archivo .md, no una carpeta.'); process.exit(2); }
    const parsed = AgentSpec.parseAgentFile(fs.readFileSync(target, 'utf8'));
    if (!parsed.frontmatter) { console.error('No se pudo leer el frontmatter: ' + parsed.issues.map(function (i) { return i.message; }).join(' ')); process.exit(1); }
    process.stdout.write(AgentSpec.accessCard({ frontmatter: parsed.frontmatter, body: parsed.body }, { scope: flags.scope }) + '\n');
    process.exit(0);
  }

  const files = collectMarkdown(target);
  const report = [];
  const namesSeen = {};
  let totalDescriptionChars = 0;

  files.forEach(function (file) {
    const text = fs.readFileSync(file, 'utf8');
    const result = AgentSpec.validateAgentFile(text, { scope: flags.scope });
    const fm = result.parsed.frontmatter;
    const entry = { file: file, name: fm && fm.name ? String(fm.name) : null, diagnostics: result.diagnostics, skipped: false };

    // Sobre una carpeta, un .md sin name (o sin frontmatter) es "documentación" para Claude Code, no un agente.
    if (fs.statSync(target).isDirectory() && (!fm || fm.name === undefined || fm.name === null)) {
      entry.skipped = true;
      entry.diagnostics = [{ level: 'info', field: null, code: 'documentation', message: 'Sin frontmatter con "name": Claude Code lo trata como documentación y lo ignora.' }];
    } else if (entry.name) {
      const dir = path.dirname(file);
      const key = dir + '::' + entry.name;
      if (namesSeen[key]) {
        entry.diagnostics.push({ level: 'warn', field: 'name', code: 'name-duplicate', message: 'El name "' + entry.name + '" ya lo usa ' + path.basename(namesSeen[key]) + ' en la misma carpeta: Claude Code carga solo uno.' });
      }
      namesSeen[key] = file;
      if (fm && typeof fm.description === 'string') totalDescriptionChars += fm.description.length;
    }
    report.push(entry);
  });

  const summary = { errors: 0, warnings: 0, infos: 0, agents: report.filter(function (r) { return !r.skipped; }).length };
  report.forEach(function (r) {
    r.diagnostics.forEach(function (d) {
      if (d.level === 'error') summary.errors++;
      else if (d.level === 'warn') summary.warnings++;
      else summary.infos++;
    });
  });
  if (totalDescriptionChars > 60000) {
    summary.warnings++;
    report.push({ file: target, name: null, skipped: false, diagnostics: [{ level: 'warn', field: 'description', code: 'description-budget', message: 'Las descripciones suman ~' + Math.round(totalDescriptionChars / 4) + ' tokens (límite de aviso: 15.000).' }] });
  }

  if (flags.json) {
    console.log(JSON.stringify({ summary: summary, files: report }, null, 2));
  } else {
    const icon = { error: '✖', warn: '▲', info: '·' };
    report.forEach(function (r) {
      console.log((r.skipped ? '○ ' : '● ') + r.file + (r.name ? '  (' + r.name + ')' : ''));
      if (!r.diagnostics.length) console.log('    ✔ sin observaciones');
      r.diagnostics.forEach(function (d) {
        console.log('    ' + icon[d.level] + ' ' + d.level.padEnd(5) + (d.field ? ' ' + d.field + ' — ' : ' ') + d.message + '  [' + d.code + ']');
      });
    });
    console.log('\n' + summary.agents + ' agente(s) · ' + summary.errors + ' error(es) · ' + summary.warnings + ' advertencia(s) · ' + summary.infos + ' nota(s)');
    console.log('Parser YAML propio (subconjunto). Para una verificación final con el parser real: claude plugin validate <carpeta agents>');
  }

  process.exit(summary.errors > 0 || (flags.strict && summary.warnings > 0) ? 1 : 0);
}

if (require.main === module) run(process.argv);

module.exports = { run: run };
