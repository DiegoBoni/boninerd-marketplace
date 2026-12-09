'use strict';
/*
 * Tests de la skill agent-builder. Sin dependencias: `node --test` desde la raíz de la skill.
 * Las reglas del validador se verifican por `code` (los mensajes están en español y pueden cambiar).
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const Spec = require(path.join(ROOT, 'scripts', 'agent-spec.js'));
const Build = require(path.join(ROOT, 'scripts', 'build-studio.js'));
const VALIDATE = path.join(ROOT, 'scripts', 'validate-agent.js');
const BUILD = path.join(ROOT, 'scripts', 'build-studio.js');

const DESC = 'Revisa código recién modificado en busca de bugs y riesgos de seguridad. Use proactively after writing code.';
const BODY = [
  'Sos un revisor de código senior. Tu único trabajo es encontrar problemas reales en el cambio actual.',
  '',
  'Cuando te invoquen:',
  '1. Corré git diff para ver qué cambió.',
  '2. Leé los archivos tocados con su contexto.',
  '3. Verificá cada hallazgo contra el código antes de reportarlo.',
  '',
  'Devolvé los hallazgos por prioridad con archivo:línea. Si no hay nada que reportar, decilo. No modifiques archivos.',
].join('\n');

function codes(frontmatter, opts, body) {
  const list = Spec.validate({ frontmatter: frontmatter, body: body === undefined ? BODY : body }, opts || {});
  return list.map(function (d) { return d.code; });
}
function base(extra) { return Object.assign({ name: 'rev', description: DESC }, extra || {}); }

function tmpDir() { return fs.mkdtempSync(path.join(os.tmpdir(), 'agent-builder-')); }
function run(script, args) {
  const r = spawnSync(process.execPath, [script].concat(args), { encoding: 'utf8' });
  return { status: r.status, out: r.stdout, err: r.stderr };
}

// ───────────────────────── Spec: campos ─────────────────────────
test('el spec define exactamente los 19 campos del frontmatter, en el orden canónico', () => {
  assert.equal(Spec.FIELDS.length, 19);
  assert.deepEqual(Spec.FIELDS.map((f) => f.key), Spec.FIELD_ORDER);
  assert.deepEqual(Spec.FIELDS.filter((f) => f.required).map((f) => f.key), ['name', 'description']);
  Spec.FIELDS.forEach((f) => {
    assert.ok(f.summary && f.whenOmitted, 'el campo ' + f.key + ' documenta qué hace y qué pasa si se omite');
  });
});

// ───────────────────────── YAML ─────────────────────────
test('parseYaml: escalares, listas, flow, comillas, block scalars y comentarios', () => {
  const y = Spec.parseYaml(
    ['a: 1', 'b: |', '  x', '  y', 'c: >-', '  p', '  q', 'd: [1, "two", three]', 'e: {k: v}', 'f: "q # no es comentario" # sí es comentario', 'g: true', 'h: null'].join('\n') + '\n'
  );
  assert.deepEqual(y.value, { a: 1, b: 'x\ny\n', c: 'p q', d: [1, 'two', 'three'], e: { k: 'v' }, f: 'q # no es comentario', g: true, h: null });
  assert.deepEqual(y.dupKeys, []);
});

test('parseYaml: listas de mapas anidadas (hooks / mcpServers)', () => {
  const y = Spec.parseYaml(
    ['hooks:', '  PreToolUse:', '    - matcher: Bash', '      hooks:', '        - type: command', '          command: ./check.sh'].join('\n') + '\n'
  );
  assert.deepEqual(y.value, { hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: './check.sh' }] }] } });
});

test('parseYaml: detecta claves duplicadas', () => {
  const y = Spec.parseYaml('name: a\nname: b\n');
  assert.deepEqual(y.dupKeys, ['name']);
});

test('parseAgentFile: separa frontmatter y cuerpo, y reporta archivos rotos', () => {
  const ok = Spec.parseAgentFile('---\nname: x\ndescription: y\n---\n\nHola mundo\n');
  assert.deepEqual(ok.frontmatter, { name: 'x', description: 'y' });
  assert.equal(ok.body.trim(), 'Hola mundo');

  const sinFm = Spec.parseAgentFile('Solo texto\n');
  assert.equal(sinFm.frontmatter, null);
  assert.ok(sinFm.issues.some((i) => i.code === 'no-frontmatter'));

  const sinCierre = Spec.parseAgentFile('---\nname: x\ndescription: y\n\nHola\n');
  assert.ok(sinCierre.issues.some((i) => i.code === 'frontmatter-unclosed'));

  const crlf = Spec.parseAgentFile('---\r\nname: x\r\ndescription: y\r\n---\r\n\r\nHola\r\n');
  assert.deepEqual(crlf.frontmatter, { name: 'x', description: 'y' });
});

test('emitAgentFile → parseAgentFile es un roundtrip sin pérdidas para todos los presets', () => {
  Spec.PRESETS.forEach((preset) => {
    const text = Spec.emitAgentFile({ frontmatter: preset.frontmatter, body: preset.body });
    const back = Spec.parseAgentFile(text);
    assert.deepEqual(back.frontmatter, preset.frontmatter, 'roundtrip del preset ' + preset.id);
    assert.equal(back.body.trim(), preset.body.trim(), 'cuerpo del preset ' + preset.id);
  });
});

test('emitFrontmatter respeta el orden canónico aunque el objeto venga desordenado', () => {
  const out = Spec.emitFrontmatter({ color: 'red', model: 'haiku', description: 'd', name: 'n' });
  const keys = out.split('\n').map((l) => l.split(':')[0]);
  assert.deepEqual(keys, ['name', 'description', 'model', 'color']);
});

test('emitFrontmatter: strings con caracteres especiales sobreviven al roundtrip', () => {
  const tricky = {
    name: 'tricky',
    description: 'Con "comillas", dos puntos: y # numeral, más ¡acentos! y emoji 🙂',
    initialPrompt: 'Primera línea\nSegunda línea',
  };
  const back = Spec.parseAgentFile(Spec.emitAgentFile({ frontmatter: tricky, body: BODY }));
  assert.deepEqual(back.frontmatter, tricky);
});

// ───────────────────────── Validador ─────────────────────────
test('un agente razonable no tiene errores ni advertencias', () => {
  const list = Spec.validate({ frontmatter: base({ tools: 'Read, Grep, Glob', model: 'sonnet', color: 'blue' }), body: BODY }, {});
  assert.deepEqual(list.filter((d) => d.level !== 'info'), []);
});

test('todos los presets validan sin errores ni advertencias', () => {
  Spec.PRESETS.forEach((preset) => {
    const bad = Spec.validate(preset, {}).filter((d) => d.level !== 'info');
    assert.deepEqual(bad, [], 'preset ' + preset.id);
  });
});

const RULES = [
  // [descripción, frontmatter, opts, body, código esperado, nivel]
  ['name faltante', { description: DESC }, {}, undefined, 'name-missing', 'error'],
  ['name con ":"', { name: 'a:b', description: DESC }, {}, undefined, 'name-colon', 'error'],
  ['name empieza con "-"', { name: '-a', description: DESC }, {}, undefined, 'name-dash', 'error'],
  ['description faltante', { name: 'x' }, {}, undefined, 'description-missing', 'error'],
  ['description muy corta', { name: 'x', description: 'hola' }, {}, undefined, 'description-short', 'warn'],
  ['description sin disparador', { name: 'x', description: 'hola' }, {}, undefined, 'description-no-trigger', 'info'],
  ['tools vacío', base({ tools: '' }), {}, undefined, 'tools-empty', 'error'],
  ['tools omitido hereda todo', base(), {}, undefined, 'tools-inherit-all', 'info'],
  ['tool desconocida', base({ tools: 'Read, Frobnicate' }), {}, undefined, 'tool-unknown', 'warn'],
  ['tool que siempre se quita', base({ tools: 'Read, AskUserQuestion' }), {}, undefined, 'tool-stripped', 'warn'],
  ['Bash puede escribir', base({ tools: 'Read, Bash' }), {}, undefined, 'bash-can-write', 'info'],
  ['tools y disallowedTools se pisan', base({ tools: 'Read, Edit', disallowedTools: 'Edit' }), {}, undefined, 'tool-conflict', 'warn'],
  ['Agent(...) como allowlist', base({ tools: 'Agent(a, b), Read' }), {}, undefined, 'tool-agent-allowlist', 'info'],
  ['specifier en disallowedTools', base({ disallowedTools: 'Bash(git push *)' }), {}, undefined, 'disallowed-specifier', 'warn'],
  ['modelo desconocido', base({ model: 'gpt4' }), {}, undefined, 'model-unknown', 'warn'],
  ['permissionMode inválido', base({ permissionMode: 'yolo' }), {}, undefined, 'permission-invalid', 'error'],
  ['bypassPermissions', base({ permissionMode: 'bypassPermissions' }), {}, undefined, 'permission-bypass', 'warn'],
  ['plan con herramientas de escritura', base({ permissionMode: 'plan', tools: 'Read, Write' }), {}, undefined, 'plan-with-write', 'info'],
  ['maxTurns inválido', base({ maxTurns: 0 }), {}, undefined, 'maxturns-invalid', 'error'],
  ['autoCompactWindow menor a 100000', base({ autoCompactWindow: 5000 }), {}, undefined, 'compact-invalid', 'error'],
  ['skills no es lista', base({ skills: 'a' }), {}, undefined, 'skills-not-list', 'warn'],
  ['mcpServers con type inválido', base({ mcpServers: [{ x: { type: 'carrier' } }] }), {}, undefined, 'mcp-type', 'error'],
  ['hook con evento desconocido', base({ hooks: { OnBoot: [] } }), {}, undefined, 'hook-event', 'warn'],
  ['memory inválido', base({ memory: 'global' }), {}, undefined, 'memory-invalid', 'error'],
  ['memory suma herramientas de escritura', base({ memory: 'project', tools: 'Read, Grep' }), {}, undefined, 'memory-tools', 'info'],
  ['effort inválido', base({ effort: 'ultra' }), {}, undefined, 'effort-invalid', 'error'],
  ['isolation inválido', base({ isolation: 'docker' }), {}, undefined, 'isolation-invalid', 'error'],
  ['color inválido', base({ color: 'magenta' }), {}, undefined, 'color-invalid', 'error'],
  ['campo desconocido (typo)', base({ tool: 'Read' }), {}, undefined, 'unknown-field', 'warn'],
  ['cacheTtl fuera de experimental', base({ cacheTtl: '1h' }), {}, undefined, 'cachettl-root', 'warn'],
  ['hooks en un plugin', base({ hooks: { PreToolUse: [] } }), { scope: 'plugin' }, undefined, 'ignored-in-plugin', 'warn'],
  ['color en --agents', base({ color: 'red' }), { scope: 'cli' }, undefined, 'ignored-in-cli', 'info'],
  ['conector declarado pero no permitido en tools', base({ tools: 'Read', mcpServers: ['github'] }), {}, undefined, 'mcp-not-allowed', 'info'],
  ['cuerpo vacío', base(), {}, '', 'body-empty', 'warn'],
  ['cuerpo muy corto', base(), {}, 'hola', 'body-short', 'info'],
];

RULES.forEach((rule) => {
  test('validador: ' + rule[0] + ' → ' + rule[4], () => {
    const list = Spec.validate({ frontmatter: rule[1], body: rule[3] === undefined ? BODY : rule[3] }, rule[2]);
    const hit = list.find((d) => d.code === rule[4]);
    assert.ok(hit, 'se esperaba el código ' + rule[4] + ' pero salió: ' + list.map((d) => d.code).join(', '));
    assert.equal(hit.level, rule[5]);
  });
});

test('unknown-field sugiere el campo correcto ("¿quisiste decir…?")', () => {
  const d = Spec.validate({ frontmatter: base({ tool: 'Read' }), body: BODY }, {}).find((x) => x.code === 'unknown-field');
  assert.match(d.message, /tools/);
  assert.equal(d.field, 'tool');
  assert.equal(Spec.suggest('tool', ['tools', 'name']), 'tools');
  assert.equal(Spec.suggest('zzzzzz', ['tools', 'name']), null);
});

test('validateAgentFile: errores de estructura salen como diagnósticos', () => {
  const sinFm = Spec.validateAgentFile('hola', {});
  assert.ok(sinFm.diagnostics.some((d) => d.code === 'no-frontmatter' && d.level === 'error'));
  const rota = Spec.validateAgentFile('---\nname: [oops\n---\ncuerpo\n', {});
  assert.ok(rota.diagnostics.some((d) => d.level === 'error'));
  const dup = Spec.validateAgentFile('---\nname: a\nname: b\ndescription: ' + DESC + '\n---\n' + BODY + '\n', {});
  assert.ok(dup.diagnostics.some((d) => d.code === 'duplicate-key'));
});

test('sortDiagnostics ordena error → warn → info', () => {
  const sorted = Spec.sortDiagnostics([
    { level: 'info', code: 'a' },
    { level: 'error', code: 'b' },
    { level: 'warn', code: 'c' },
  ]);
  assert.deepEqual(sorted.map((d) => d.level), ['error', 'warn', 'info']);
});

// ───────────────────────── Otras salidas ─────────────────────────
test('toolBase / parseToolList', () => {
  assert.equal(Spec.toolBase('Agent(a, b)'), 'Agent');
  assert.equal(Spec.toolBase('Bash(git *)'), 'Bash');
  assert.deepEqual(Spec.parseToolList('Read, Grep, Agent(a, b)'), ['Read', 'Grep', 'Agent(a, b)']);
  assert.deepEqual(Spec.parseToolList(['Read', 'Grep']), ['Read', 'Grep']);
});

test('toCliJson: no incluye color ni experimental (--agents los ignora)', () => {
  const full = Spec.PRESETS.find((p) => p.id === 'full-example');
  const json = Spec.toCliJson(full);
  const def = json['release-guardian'];
  assert.ok(def, 'la clave es el name del agente');
  assert.equal(def.color, undefined);
  assert.equal(def.experimental, undefined);
  assert.equal(def.model, 'sonnet');
  assert.ok(Array.isArray(def.tools));
});

test('agentPath devuelve la ruta según el scope', () => {
  assert.equal(Spec.agentPath('x', 'project'), '.claude/agents/x.md');
  assert.equal(Spec.agentPath('x', 'user'), '~/.claude/agents/x.md');
  assert.match(Spec.agentPath('x', 'plugin'), /agents\/x\.md$/);
  assert.match(Spec.agentPath('x', 'cli'), /--agents/);
});

test('faceModel: slots on / inherit / off y determinismo', () => {
  const inherit = Spec.faceModel({ name: 'x', description: 'd' });
  assert.equal(inherit.slots.read, 'inherit');
  assert.equal(inherit.slots.shell, 'inherit');

  const ro = Spec.faceModel({ name: 'x', description: 'd', tools: 'Read, Grep' });
  assert.equal(ro.slots.read, 'on');
  assert.equal(ro.slots.write, 'off');
  assert.equal(ro.slots.shell, 'off');

  const withMemory = Spec.faceModel({ name: 'x', description: 'd', tools: 'Read', memory: 'user' });
  assert.equal(withMemory.slots.memory, 'on');
  assert.equal(withMemory.slots.write, 'on', 'memory suma Read/Write/Edit');

  assert.deepEqual(Spec.faceModel(Spec.PRESETS[0].frontmatter), Spec.faceModel(Spec.PRESETS[0].frontmatter));
  Spec.SLOT_ORDER.forEach((slot) => assert.ok(slot in inherit.slots, 'slot ' + slot));
});

// ───────────────────────── Plantillas y documentación ─────────────────────────
test('templates/agent-full.md: valida sin errores y coincide con el preset full-example', () => {
  const text = fs.readFileSync(path.join(ROOT, 'templates', 'agent-full.md'), 'utf8');
  const result = Spec.validateAgentFile(text, {});
  assert.deepEqual(result.diagnostics.filter((d) => d.level !== 'info'), []);
  const fm = result.parsed.frontmatter;
  assert.deepEqual(Object.keys(fm).sort(), Spec.FIELD_ORDER.slice().sort(), 'la plantilla trae los 19 campos');
  assert.deepEqual(fm, Spec.PRESETS.find((p) => p.id === 'full-example').frontmatter);
});

test('templates/agent-minimal.md: valida sin errores ni advertencias', () => {
  const text = fs.readFileSync(path.join(ROOT, 'templates', 'agent-minimal.md'), 'utf8');
  const result = Spec.validateAgentFile(text, {});
  assert.deepEqual(result.diagnostics.filter((d) => d.level !== 'info'), []);
});

test('SKILL.md: frontmatter válido de skill y las rutas que menciona existen', () => {
  const text = fs.readFileSync(path.join(ROOT, 'SKILL.md'), 'utf8');
  const parsed = Spec.parseAgentFile(text);
  assert.equal(parsed.frontmatter.name, 'agent-builder');
  assert.ok(parsed.frontmatter.description.length > 80 && parsed.frontmatter.description.length < 1024);
  [
    'scripts/agent-spec.js',
    'scripts/validate-agent.js',
    'scripts/build-studio.js',
    'scripts/list-mcp.js',
    'scripts/open-studio.js',
    'studio/studio.src.html',
    'studio/agent-studio.html',
    'templates/agent-full.md',
    'templates/agent-minimal.md',
    'reference/frontmatter.md',
    'reference/prompt-guide.md',
    'tests/agent-builder.test.js',
  ].forEach((rel) => {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), 'falta ' + rel);
    assert.ok(text.indexOf(rel) !== -1, 'SKILL.md no menciona ' + rel);
  });
});

test('reference/frontmatter.md documenta cada uno de los 19 campos', () => {
  const text = fs.readFileSync(path.join(ROOT, 'reference', 'frontmatter.md'), 'utf8');
  Spec.FIELD_ORDER.forEach((key) => {
    const needle = key === 'experimental' ? 'experimental.cacheTtl' : '`' + key + '`';
    assert.ok(text.indexOf(needle) !== -1, 'reference/frontmatter.md no menciona ' + key);
  });
});

// ───────────────────────── CLI ─────────────────────────
test('CLI: plantillas → exit 0', () => {
  assert.equal(run(VALIDATE, [path.join(ROOT, 'templates', 'agent-full.md')]).status, 0);
  assert.equal(run(VALIDATE, [path.join(ROOT, 'templates', 'agent-minimal.md')]).status, 0);
});

test('CLI: agente con errores → exit 1; --json es parseable', () => {
  const dir = tmpDir();
  const file = path.join(dir, 'roto.md');
  fs.writeFileSync(file, '---\nname: roto\ndescription: ' + DESC + '\ncolor: magenta\n---\n' + BODY + '\n');
  const r = run(VALIDATE, [file]);
  assert.equal(r.status, 1);
  assert.match(r.out, /color-invalid/);
  const j = run(VALIDATE, [file, '--json']);
  assert.equal(j.status, 1);
  const parsed = JSON.parse(j.out);
  assert.equal(parsed.summary.errors, 1);
  assert.equal(parsed.files[0].name, 'roto');
});

test('CLI: --strict convierte warnings en exit 1', () => {
  const dir = tmpDir();
  const file = path.join(dir, 'warn.md');
  fs.writeFileSync(file, '---\nname: warn\ndescription: ' + DESC + '\ntools: Read, Frobnicate\n---\n' + BODY + '\n');
  assert.equal(run(VALIDATE, [file]).status, 0);
  assert.equal(run(VALIDATE, [file, '--strict']).status, 1);
});

test('CLI: --scope plugin avisa de campos ignorados', () => {
  const dir = tmpDir();
  const file = path.join(dir, 'p.md');
  fs.writeFileSync(file, '---\nname: p\ndescription: ' + DESC + '\nhooks:\n  Stop:\n    - hooks:\n        - type: command\n          command: ./x.sh\n---\n' + BODY + '\n');
  assert.match(run(VALIDATE, [file, '--scope', 'plugin']).out, /ignored-in-plugin/);
});

test('CLI: carpeta → saltea .md sin name (documentación) y avisa nombres duplicados', () => {
  const dir = tmpDir();
  const mk = (n, name) => fs.writeFileSync(path.join(dir, n), '---\nname: ' + name + '\ndescription: ' + DESC + '\n---\n' + BODY + '\n');
  mk('a.md', 'igual');
  mk('b.md', 'igual');
  fs.writeFileSync(path.join(dir, 'README.md'), '# Solo documentación\n');
  const j = JSON.parse(run(VALIDATE, [dir, '--json']).out);
  assert.equal(j.summary.agents, 2);
  const readme = j.files.find((f) => /README\.md$/.test(f.file));
  assert.equal(readme.skipped, true);
  assert.ok(j.files.some((f) => f.diagnostics.some((d) => d.code === 'name-duplicate')));
});

test('CLI: --card imprime la ficha de aprobación de un agente', () => {
  const r = run(VALIDATE, [path.join(ROOT, 'templates', 'agent-full.md'), '--card', '--scope', 'user']);
  assert.equal(r.status, 0, r.err);
  assert.ok(/^# Ficha de seguridad: release-guardian/.test(r.out));
  assert.ok(r.out.indexOf('~/.claude/agents/release-guardian.md') !== -1 && r.out.indexOf('## Controles') !== -1);
  assert.equal(run(VALIDATE, [ROOT + '/templates', '--card']).status, 2, 'una carpeta no admite --card');
});

test('CLI: uso incorrecto → exit 2', () => {
  assert.equal(run(VALIDATE, []).status, 2);
  assert.equal(run(VALIDATE, ['no-existe.md']).status, 2);
  assert.equal(run(VALIDATE, [path.join(ROOT, 'templates', 'agent-minimal.md'), '--scope', 'nope']).status, 2);
});

// ───────────────────────── Empresas, lenguaje simple y conectores ─────────────────────────
const SECRET_INPUTS = {
  json: JSON.stringify({ mcpServers: {
    remoto: { type: 'http', url: 'https://api.ejemplo.com/mcp?key=SECRETO-URL', headers: { Authorization: 'Bearer SECRETO-HDR' } },
    local: { command: 'npx', args: ['srv', '--password=SECRETO-ARG'], env: { API_KEY: 'SECRETO-ENV' } },
  } }),
  cli: [
    'Checking MCP server health...',
    '',
    'github: https://api.githubcopilot.com/mcp/?token=SECRETO-CLI (HTTP) - ✓ Connected',
    'claude.ai Gmail: https://gmail.mcp.claude.com/mcp - ! Needs authentication',
    'playwright: npx @playwright/mcp@latest - ✓ Connected',
  ].join('\n'),
};

test('plantillas: hay 6 de empresa + técnicas, todas con equipo y descripción corta', () => {
  const biz = Spec.PRESETS.filter((p) => p.area === 'empresa');
  const tech = Spec.PRESETS.filter((p) => p.area === 'tecnico');
  assert.equal(biz.length, 6);
  assert.equal(biz.length + tech.length, Spec.PRESETS.length, 'todas tienen area');
  Spec.PRESETS.forEach((p) => {
    assert.ok(p.team && p.blurb && p.label, 'faltan datos de presentación en ' + p.id);
    assert.ok(p.blurb.length <= 120, 'blurb demasiado largo en ' + p.id);
  });
  assert.equal(new Set(Spec.PRESETS.map((p) => p.id)).size, Spec.PRESETS.length, 'ids únicos');
});

test('plantillas de empresa: son conservadoras (nada de bypass, siempre un límite de pasos)', () => {
  Spec.PRESETS.filter((p) => p.area === 'empresa').forEach((p) => {
    assert.notEqual(p.frontmatter.permissionMode, 'bypassPermissions', p.id);
    assert.ok(p.frontmatter.maxTurns > 0, p.id + ' sin maxTurns');
    assert.ok(p.frontmatter.tools, p.id + ' debe declarar tools (mínimo privilegio)');
    assert.notEqual(Spec.summarizeAccess(p.frontmatter).level, 'alto', p.id + ' no debería ser de riesgo alto');
  });
});

test('PLAIN: cada uno de los 19 campos (y el cuerpo) tiene nombre y explicación en lenguaje simple', () => {
  Spec.FIELD_ORDER.concat(['body']).forEach((key) => {
    const pl = Spec.PLAIN[key];
    assert.ok(pl && pl.label && pl.what, 'falta PLAIN.' + key);
    assert.ok(pl.what.length >= 20 && pl.what.length <= 240, 'PLAIN.' + key + ' debería ser una explicación corta');
    if (pl.risk) assert.ok(Spec.RISK_LABEL[pl.risk], 'riesgo inválido en PLAIN.' + key);
  });
});

test('TOOL_GROUPS / TOOL_PLAIN: cada herramienta agrupada es conocida y tiene explicación', () => {
  const known = new Set(Spec.TOOLS.map((t) => t.name));
  const seen = new Set();
  Spec.TOOL_GROUPS.forEach((g) => {
    assert.ok(Spec.RISK_LABEL[g.risk], 'riesgo de grupo ' + g.id);
    g.tools.forEach((t) => {
      assert.ok(known.has(t), t + ' no existe en TOOLS');
      assert.ok(!seen.has(t), t + ' repetida en dos grupos');
      seen.add(t);
      assert.ok(Spec.TOOL_PLAIN[t] && Spec.TOOL_PLAIN[t][0] && Spec.TOOL_PLAIN[t][1], 'falta TOOL_PLAIN.' + t);
    });
  });
  assert.ok(['Read', 'Bash', 'Edit', 'WebFetch', 'Agent'].every((t) => seen.has(t)));
});

test('slugify: minúsculas, sin tildes ni símbolos, sin guiones sobrantes', () => {
  assert.equal(Spec.slugify('Revisor de Contratos Ñandú!'), 'revisor-de-contratos-nandu');
  assert.equal(Spec.slugify('  --Hola__Mundo--  '), 'hola-mundo');
  assert.equal(Spec.slugify('a:b'), 'a-b');
  assert.equal(Spec.slugify(''), '');
  assert.equal(Spec.slugify('Análisis & Finanzas 2026'), 'analisis-finanzas-2026');
});

test('mcpToolPattern / mcpNames: normaliza como Claude Code', () => {
  assert.equal(Spec.mcpToolPattern('github'), 'mcp__github__*');
  assert.equal(Spec.mcpToolPattern('claude.ai Gmail'), 'mcp__claude_ai_Gmail__*');
  assert.deepEqual(Spec.mcpNames({ mcpServers: ['a', { b: { type: 'stdio' } }] }), ['a', 'b']);
  assert.deepEqual(Spec.mcpNames({}), []);
});

test('summarizeAccess: nivel de riesgo y qué puede / qué no puede', () => {
  const ro = Spec.summarizeAccess({ name: 'x', description: DESC, tools: 'Read, Grep, Glob', maxTurns: 10 });
  assert.equal(ro.level, 'bajo');
  assert.ok(ro.cannot.some((c) => c.id === 'shell') && ro.cannot.some((c) => c.id === 'write'));
  assert.ok(ro.checklist.every((c) => typeof c.ok === 'boolean' && c.text));

  const sh = Spec.summarizeAccess({ name: 'x', description: DESC, tools: 'Read, Bash' });
  assert.equal(sh.level, 'alto');
  assert.ok(sh.can.some((c) => c.id === 'shell' && c.risk === 'alto'));

  const web = Spec.summarizeAccess({ name: 'x', description: DESC, tools: 'Read, WebFetch' });
  assert.equal(web.level, 'medio');

  const all = Spec.summarizeAccess({ name: 'x', description: DESC });
  assert.equal(all.level, 'alto', 'sin tools hereda todo: debe ser alto');

  const byp = Spec.summarizeAccess({ name: 'x', description: DESC, tools: 'Read', permissionMode: 'bypassPermissions' });
  assert.equal(byp.level, 'alto', 'bypassPermissions fuerza riesgo alto');

  const partial = Spec.summarizeAccess({ name: 'x', description: DESC, disallowedTools: 'Bash' });
  assert.ok(partial.can.some((c) => c.id === 'shell'), 'bloquear solo Bash deja PowerShell/Monitor: sigue pudiendo ejecutar comandos');
  const blocked = Spec.summarizeAccess({ name: 'x', description: DESC, disallowedTools: 'Bash, PowerShell, Monitor, Edit, Write, NotebookEdit' });
  assert.ok(blocked.cannot.some((c) => c.id === 'shell') && blocked.cannot.some((c) => c.id === 'write'), 'bloqueando todo el grupo sí figura como "no puede"');
});

test('accessCard: ficha en markdown con propósito, ruta, riesgo, permisos y controles', () => {
  const p = Spec.PRESETS.find((x) => x.id === 'contract-reviewer');
  const card = Spec.accessCard({ frontmatter: p.frontmatter, body: p.body }, { scope: 'user' });
  assert.ok(/^# Ficha de seguridad: revisor-de-contratos/.test(card));
  ['**Para qué sirve:**', '**Dónde se guarda:**', '~/.claude/agents/revisor-de-contratos.md', '**Nivel de riesgo:**', '## Puede', '## No puede', '## Controles'].forEach((t) => {
    assert.ok(card.indexOf(t) !== -1, 'la ficha no incluye ' + t);
  });
  assert.ok(!/---\n/.test(card.split('\n').slice(0, 3).join('\n')), 'no mezcla frontmatter');
});

test('parseMcpInventory: entiende .mcp.json, claude mcp list, nombres sueltos y el JSON de list-mcp', () => {
  const j = Spec.parseMcpInventory(SECRET_INPUTS.json);
  assert.deepEqual(j.servers.map((s) => s.name).sort(), ['local', 'remoto']);
  assert.equal(j.servers.find((s) => s.name === 'remoto').type, 'http');
  assert.equal(j.servers.find((s) => s.name === 'local').type, 'stdio');

  const c = Spec.parseMcpInventory(SECRET_INPUTS.cli);
  assert.deepEqual(c.servers.map((s) => s.name), ['github', 'claude.ai Gmail', 'playwright']);
  assert.equal(c.servers[0].status, 'conectado');
  assert.ok(/inicio|sesi|auth/i.test(c.servers[1].status), 'detecta "Needs authentication": ' + c.servers[1].status);

  assert.deepEqual(Spec.parseMcpInventory('github, playwright\nslack').servers.map((s) => s.name), ['github', 'playwright', 'slack']);
  assert.deepEqual(Spec.parseMcpInventory({ servers: [{ name: 'a', type: 'http', origin: 'proyecto' }] }).servers.map((s) => s.name), ['a']);
  assert.deepEqual(Spec.parseMcpInventory('').servers, []);
  assert.deepEqual(Spec.parseMcpInventory('{ esto no es json').servers.map((s) => s.name).length >= 0, true, 'no explota con JSON roto');
});

test('parseMcpInventory: NUNCA devuelve claves, URLs, headers, args ni env', () => {
  [SECRET_INPUTS.json, SECRET_INPUTS.cli].forEach((input) => {
    const out = JSON.stringify(Spec.parseMcpInventory(input));
    assert.ok(!/SECRETO/.test(out), 'se filtró un secreto: ' + out);
    assert.ok(!/https?:\/\//.test(out), 'se filtró una URL: ' + out);
    assert.ok(!/password|token|Bearer|API_KEY/i.test(out), 'se filtró un dato sensible: ' + out);
  });
  Spec.parseMcpInventory(SECRET_INPUTS.json).servers.forEach((s) => {
    assert.deepEqual(Object.keys(s).filter((k) => ['name', 'origin', 'type', 'status'].indexOf(k) === -1), [], 'campos de más en ' + s.name);
  });
});

test('parseMcpInventory: sanea nombres (caracteres de control, largo y duplicados)', () => {
  const r = Spec.parseMcpInventory({ mcpServers: { 'ok\u0007name': {}, dup: {} } });
  assert.ok(r.servers.every((s) => !/[\u0000-\u001f]/.test(s.name)));
  const dup = Spec.parseMcpInventory('a: x\na: y');
  assert.equal(dup.servers.length, 1);
});

// ───────────────────────── CLI: list-mcp / open-studio ─────────────────────────
const LIST_MCP = path.join(ROOT, 'scripts', 'list-mcp.js');
const OPEN_STUDIO = path.join(ROOT, 'scripts', 'open-studio.js');

function projectWithMcp() {
  const dir = tmpDir();
  fs.writeFileSync(path.join(dir, '.mcp.json'), SECRET_INPUTS.json);
  fs.writeFileSync(path.join(dir, 'agente.md'), '---\nname: cargado\ndescription: Viene de un archivo\ntools: Read\n---\n\nCuerpo </script><b>x</b> & "comillas"');
  return dir;
}

test('CLI list-mcp --json: devuelve nombres y tipos, jamás secretos', () => {
  const dir = projectWithMcp();
  const home = tmpDir(); // HOME vacío: que no lea el ~/.claude.json real de quien corre el test
  const r = spawnSync(process.execPath, [LIST_MCP, '--json', '--cwd', dir], { encoding: 'utf8', env: Object.assign({}, process.env, { HOME: home, USERPROFILE: home }) });
  assert.equal(r.status, 0, r.stderr);
  const data = JSON.parse(r.stdout);
  assert.deepEqual(data.servers.map((s) => s.name).sort(), ['local', 'remoto']);
  assert.ok(!/SECRETO|api\.ejemplo/.test(r.stdout), 'filtró secretos: ' + r.stdout);
});

test('CLI list-mcp: sin conectores sale 0 con un mensaje claro', () => {
  const dir = tmpDir(); const home = tmpDir();
  const r = spawnSync(process.execPath, [LIST_MCP, '--cwd', dir], { encoding: 'utf8', env: Object.assign({}, process.env, { HOME: home, USERPROFILE: home }) });
  assert.equal(r.status, 0);
  assert.ok(/No encontré/.test(r.stdout));
});

test('CLI open-studio: genera una copia con conectores y agente precargados, sin secretos ni romper el HTML', () => {
  const dir = projectWithMcp(); const home = tmpDir();
  const out = path.join(dir, 'salida', 'estudio.html');
  const r = spawnSync(process.execPath, [OPEN_STUDIO, '--cwd', dir, '--agent', path.join(dir, 'agente.md'), '--out', out], { encoding: 'utf8', env: Object.assign({}, process.env, { HOME: home, USERPROFILE: home }) });
  assert.equal(r.status, 0, r.stderr);
  const html = fs.readFileSync(out, 'utf8');
  assert.ok(!/SECRETO|api\.ejemplo/.test(html), 'la copia filtró secretos');
  const inv = /<script type="application\/json" id="mcp-inventory">([\s\S]*?)<\/script>/.exec(html);
  assert.ok(inv, 'falta #mcp-inventory');
  assert.deepEqual(JSON.parse(inv[1]).servers.map((s) => s.name).sort(), ['local', 'remoto']);
  const ag = /<script type="application\/json" id="agent-initial">([\s\S]*?)<\/script>/.exec(html);
  assert.ok(ag, 'falta #agent-initial');
  assert.ok(JSON.parse(ag[1]).indexOf('</script><b>x</b>') !== -1, 'el contenido se conserva');
  assert.ok(ag[1].indexOf('</script>') === -1, '"</script>" del agente debe ir escapado dentro del JSON');
  // el original de la skill queda intacto
  assert.ok(fs.readFileSync(path.join(ROOT, 'studio', 'agent-studio.html'), 'utf8').indexOf('id="mcp-inventory"') === -1);
});

test('CLI open-studio: --no-mcp no inyecta inventario y un --agent inexistente sale con 2', () => {
  const dir = tmpDir(); const out = path.join(dir, 'e.html');
  assert.equal(spawnSync(process.execPath, [OPEN_STUDIO, '--no-mcp', '--out', out], { encoding: 'utf8' }).status, 0);
  assert.ok(fs.readFileSync(out, 'utf8').indexOf('id="mcp-inventory"') === -1);
  assert.equal(spawnSync(process.execPath, [OPEN_STUDIO, '--agent', path.join(dir, 'nope.md'), '--out', out], { encoding: 'utf8' }).status, 2);
});

// ───────────────────────── Estudio visual ─────────────────────────
test('build-studio: agent-studio.html está al día (sin drift con agent-spec.js / studio.src.html)', () => {
  const r = run(BUILD, ['--check']);
  assert.equal(r.status, 0, r.err || r.out);
});

test('build-studio: el HTML es autocontenido y el marcador fue inyectado', () => {
  const html = Build.build();
  assert.ok(html.indexOf('/*@inline:agent-spec*/') === -1);
  assert.ok(html.indexOf('FIELD_ORDER') !== -1);
  assert.ok(!/<script[^>]+src=/i.test(html), 'no carga scripts externos');
  assert.ok(!/<link[^>]+href="https?:[^"]+\.js/i.test(html));
});

test('estudio: trae lo pedido (asistente de Claude, conectores, bloqueadas con casillas, avanzados, estética cálida)', () => {
  const html = Build.build();
  ['Ajustes avanzados', 'Que Claude lo escriba por mí', 'Traer mis conectores', 'Ficha de aprobación'.slice(0, 5), 'claude.use(\'sample\')'.replace("claude.use('sample')", "use('sample')")].forEach((t) => {
    assert.ok(html.indexOf(t) !== -1, 'el estudio no contiene "' + t + '"');
  });
  assert.ok(/id="mcp-dlg"/.test(html) && /id="panel-sum"/.test(html) && /f-block-/.test(html));
  assert.ok(/Source Serif 4/.test(html) && /--accent:\s*#B4532F/i.test(html), 'paleta/tipografía de Claude');
  assert.ok(/prefers-color-scheme:\s*dark/.test(html) && /:root\[data-theme="dark"\]/.test(html), 'tema oscuro');
  assert.ok(!/localStorage\.setItem\([^)]*(url|token|secret)/i.test(html));
});

test('estudio: no usa la capability "mcp" (no pide acceso a los conectores del que mira la página)', () => {
  const html = Build.build();
  assert.ok(!/use\(\s*['"]mcp['"]\s*\)/.test(html), 'el estudio no debe llamar claude.use("mcp")');
});

test('build-studio: la variante Artifact no trae doctype/html/head/body', () => {
  const frag = Build.toArtifactFragment(Build.build());
  assert.ok(!/<!doctype/i.test(frag));
  assert.ok(!/<\/?(html|head|body)[\s>]/i.test(frag));
  assert.ok(/<script/i.test(frag), 'conserva los scripts');
});

// ───────── Firma en el chat ─────────
test('firma: ida y vuelta de 1 y 2 líneas, y apagarla la quita', () => {
  const S2 = require('../scripts/agent-spec.js');
  const one = S2.withSignature('Instrucciones.\n', ':)', 'lupa');
  assert.match(one, /^Instrucciones\.\n\n<!-- firma:inicio -->/);
  assert.match(one, /\n:\) - lupa\n/);
  assert.deepStrictEqual(S2.extractSignature(one), { body: 'Instrucciones.\n', face: ':)', bold: false, emoji: false, look: null });
  const two = S2.withSignature(one, ' /\\_/\\\n( o.o )', 'lupa');
  assert.strictEqual((two.match(/firma:inicio/g) || []).length, 1, 'no duplica el bloque');
  assert.match(two, /```text\n \/\\_\/\\\n\( o\.o \) - lupa\n```/);
  assert.strictEqual(S2.extractSignature(two).face, ' /\\_/\\\n( o.o )');
  assert.strictEqual(S2.withSignature(two, null, 'lupa'), 'Instrucciones.\n');
  const parsed = S2.parseAgentFile(S2.emitAgentFile({ frontmatter: { name: 'lupa', description: 'x' }, body: two }));
  assert.strictEqual(S2.extractSignature(parsed.body).face, ' /\\_/\\\n( o.o )');
});
test('firma: la carita ASCII sale del mismo modelo que la pixelada', () => {
  const S2 = require('../scripts/agent-spec.js');
  const fm = { name: 'revisor-prs', description: 'x', tools: 'Read', model: 'opus', effort: 'high' };
  const two = S2.asciiFace(fm, { lines: 2 });
  assert.strictEqual(two.split('\n').length, 2);
  assert.match(two.split('\n')[0], /VVV/, 'sombrero de opus');
  assert.match(two, /o_o/, 'ojos high + boca default');
  assert.strictEqual(S2.asciiFace(fm, { lines: 1 }), two.split('\n')[1]);
  assert.match(S2.asciiFace({ name: 'a', model: 'haiku', permissionMode: 'acceptEdits', effort: 'low' }), /-‿-/);
  assert.match(S2.asciiFace({ name: 'a', permissionMode: 'bypassPermissions', effort: 'max' }), /◉∀◉/);
  assert.strictEqual(S2.asciiFace(fm, { variant: 3 }), S2.asciiFace(fm, { variant: 3 }), 'determinística');
  assert.deepStrictEqual(S2.matchAsciiFace(fm, S2.asciiFace(fm, { lines: 1, variant: 4 })).lines, 1);
  assert.strictEqual(S2.matchAsciiFace(fm, ':)'), null);
  assert.strictEqual(S2.faceLines(' /\\_/\\\n( o.o )', 1), '( o.o )');
});
test('firma: límites de la carita', () => {
  const S2 = require('../scripts/agent-spec.js');
  const ids = new Set();
  S2.FACE_PRESETS.forEach((p) => {
    assert.ok(!ids.has(p.id), 'id repetido ' + p.id); ids.add(p.id);
    assert.ok(p.group && p.label, 'grupo y nombre en ' + p.id);
    assert.deepStrictEqual(S2.faceIssues(p.face), [], 'carita válida ' + p.id);
    assert.strictEqual(S2.cleanFace(p.face), p.face, 'ya viene limpia ' + p.id);
  });
  assert.strictEqual(S2.cleanFace('a\nb\nc'), 'a\nb');
  assert.strictEqual(S2.cleanFace('`x`'), "'x'");
  assert.ok(S2.faceIssues('a\nb\nc').length > 0);
  assert.strictEqual(S2.faceIssues(':)').length, 0);
});

test('firma: negrita y emoji del color, ida y vuelta', () => {
  const S2 = require('../scripts/agent-spec.js');
  const one = S2.withSignature('X', ':)', 'lupa', { bold: true, emoji: '🟢' });
  assert.match(one, /\n\*\*🟢 :\) - lupa\*\*\n/);
  assert.deepStrictEqual(S2.extractSignature(one), { body: 'X\n', face: ':)', bold: true, emoji: true, look: null });
  const two = S2.withSignature('X', ' VVV\n(o_o)', 'lupa', { bold: true, emoji: '🔵' });
  assert.match(two, /```text\n {4}VVV\n🔵 \(o_o\) - lupa\n```/, 'sin negrita en 2 líneas y sombrero corrido');
  const ex = S2.extractSignature(two);
  assert.strictEqual(ex.face, ' VVV\n(o_o)'); assert.strictEqual(ex.emoji, true); assert.strictEqual(ex.bold, false);
});

test('glosario: ids únicos, textos completos y patrones válidos', () => {
  const S2 = require('../scripts/agent-spec.js');
  const ids = new Set();
  assert.ok(S2.GLOSSARY.length >= 30);
  S2.GLOSSARY.forEach((g) => {
    assert.ok(!ids.has(g.id), 'id repetido ' + g.id); ids.add(g.id);
    assert.ok(g.term && g.plain && g.implica && g.match.length, 'completo ' + g.id);
    g.match.forEach((m) => assert.doesNotThrow(() => new RegExp('(?<![\\p{L}\\p{N}_])(?:' + m + ')(?![\\p{L}\\p{N}_])', 'iu')));
  });
  const re = (id) => new RegExp('(?<![\\p{L}\\p{N}_])(?:' + S2.GLOSSARY.find((g) => g.id === id).match.join('|') + ')(?![\\p{L}\\p{N}_])', 'iu');
  assert.ok(re('conector').test('Conectores (MCP)'));
  assert.ok(re('claude-md').test('ignora el CLAUDE.md'));
  assert.ok(!re('paso').test('pasó'), 'no corta palabras con tilde');
});

test('validador: detecta placeholders, bloques repetidos y conectores abiertos', () => {
  const S2 = require('../scripts/agent-spec.js');
  const body = 'Sos el asistente de políticas y respondés citando la fuente siempre.\n\n' + S2.BODY_SKELETON + '\n\n' + S2.BODY_SKELETON;
  const codes = S2.validate({ frontmatter: { name: 'a', description: 'b', tools: 'Read, mcp__claude_ai_Gmail__*' }, body: body }).map((d) => d.code);
  assert.ok(codes.includes('body-placeholder'));
  assert.ok(codes.includes('body-duplicate'));
  assert.ok(codes.includes('mcp-wildcard-open'));
  const ok = S2.validate({ frontmatter: { name: 'a', description: 'b', tools: 'Read, mcp__claude_ai_Gmail__*', disallowedTools: 'mcp__claude_ai_Gmail__send_message' }, body: 'Hacé esto bien. '.repeat(20) }).map((d) => d.code);
  assert.ok(!ok.includes('body-placeholder') && !ok.includes('body-duplicate') && !ok.includes('mcp-wildcard-open'));
});

test('plugin: archivos, campos que se sacan, nombre reservado y zip válido', () => {
  const S2 = require('../scripts/agent-spec.js');
  const agent = { frontmatter: { name: 'ruben', description: 'Responde políticas.', tools: 'Read', mcpServers: ['claude.ai Gmail'], permissionMode: 'plan' }, body: 'Sos Ruben.\n' };
  const r = S2.pluginFiles(agent, { command: true });
  assert.deepStrictEqual(Object.keys(r.files).sort(), ['.claude-plugin/plugin.json', 'README.md', 'agents/ruben.md', 'commands/agente.md']);
  assert.deepStrictEqual(r.dropped.sort(), ['mcpServers', 'permissionMode']);
  assert.ok(!/mcpServers|permissionMode/.test(r.files['agents/ruben.md']));
  assert.strictEqual(JSON.parse(r.files['.claude-plugin/plugin.json']).name, 'ruben');
  assert.match(r.files['commands/agente.md'], /\$ARGUMENTS/);
  assert.strictEqual(r.agentRef, 'ruben:ruben');
  assert.ok(!('settings.json' in r.files), 'no usa el "agent" de plugin (en desuso)');
  assert.ok(S2.pluginNameIssues('claude-tools').length > 0);
  assert.ok(S2.pluginNameIssues('Mi Plugin').length > 0);
  assert.strictEqual(S2.pluginNameIssues('politicas-rrhh').length, 0);
  const zip = Buffer.from(S2.zipFiles(r.files));
  assert.strictEqual(zip.readUInt32LE(0), 0x04034b50);
  const eocd = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  assert.strictEqual(zip.readUInt16LE(eocd + 10), 4, 'cuatro archivos en el índice');
  assert.ok(zip.includes(Buffer.from('agents/ruben.md')));
});

test('lenguaje natural: el pedido lleva reglas y catálogo, y la respuesta se limpia', () => {
  const S2 = require('../scripts/agent-spec.js');
  const p = S2.describePrompt('Quiero un asistente de políticas', { connectors: ['claude.ai Gmail'] });
  assert.match(p, /<descripcion>\nQuiero un asistente de políticas\n<\/descripcion>/);
  assert.match(p, /Mínimo privilegio/);
  assert.match(p, /claude\.ai Gmail/);
  assert.match(p, /- Read: /);
  const c = S2.configFromDescription({ name: 'Mi Agente RRHH', tools: ['Read', 'Inventada'], connectors: ['claude.ai Gmail', 'claude.ai Slack'],
    permissionMode: 'bypassPermissions', model: 'GPT', maxTurns: 999, color: 'violeta', body: 'Sos un asistente.' }, { connectors: ['claude.ai Gmail'] });
  assert.strictEqual(c.frontmatter.name, 'mi-agente-rrhh');
  assert.deepStrictEqual(c.frontmatter.tools, ['Read', 'mcp__claude_ai_Gmail__*']);
  assert.deepStrictEqual(c.frontmatter.mcpServers, ['claude.ai Gmail']);
  assert.strictEqual(c.frontmatter.permissionMode, undefined, 'nunca bypass');
  assert.strictEqual(c.frontmatter.model, undefined);
  assert.strictEqual(c.frontmatter.maxTurns, 200);
  assert.strictEqual(c.frontmatter.color, undefined);
  assert.strictEqual(c.dropped.length, 3);
  const empty = S2.configFromDescription(null);
  assert.strictEqual(empty.frontmatter.name, 'mi-agente');
  assert.ok(empty.body.trim().length > 0);
});

test('aspecto: bichitos, sombreros y lentes en la firma, y se recupera al importar', () => {
  const S2 = require('../scripts/agent-spec.js');
  const fm = { name: 'lupa', model: 'opus', effort: 'high' };
  const look = { creature: 'cangrejo', hat: 'galera', glasses: 'sol' };
  const f = S2.asciiFace(fm, { look: look });
  assert.match(f, /_█_\n\(\\\/\)\( ■_■ \)\(\\\/\)/);
  assert.strictEqual(S2.asciiFace(fm, { look: look, lines: 1 }), '(\\/)( ■_■ )(\\/)');
  assert.match(S2.asciiFace(fm, { look: { creature: 'calamar', hat: 'ninguno' } }), /\/\\\n\( o_o \)ʃʃ/);
  assert.strictEqual(S2.asciiFace(fm, { look: { creature: 'pulpo', hat: 'ninguno' } }), '~( o_o )~');
  assert.deepStrictEqual(S2.normLook({ creature: 'dragón', hat: 'x' }), S2.LOOK_DEFAULT);
  const body = S2.withSignature('Hola', f, 'lupa', { look: look });
  assert.match(body, /<!-- carita: cangrejo galera sol -->/);
  const ex = S2.extractSignature(body);
  assert.deepStrictEqual(ex.look, look);
  assert.deepStrictEqual(S2.matchAsciiFace(fm, ex.face, 30, ex.look), { lines: 2, variant: 0 });
});
test('make-artifact: página completa con los conectores cargados', () => {
  const os = require('os'); const fs = require('fs'); const path = require('path');
  const out = path.join(os.tmpdir(), 'fabrica-test', 'index.html');
  const { main } = require('../scripts/make-artifact.js');
  const log = console.log; console.log = () => {};
  try { assert.strictEqual(main(['--out', out, '--no-local', '--connectors', 'claude.ai Gmail, claude.ai Google Drive']), 0); } finally { console.log = log; }
  const html = fs.readFileSync(out, 'utf8');
  assert.match(html, /^<!doctype html>/i);
  assert.match(html, /<title>Fábrica de agentes<\/title>/);
  assert.match(html, /id="mcp-inventory">\{[^<]*"claude\.ai Google Drive"/);
});

test('estudio: cada renglón del resumen va en un solo elemento (el glosario no rompe la grilla)', () => {
  const src = fs.readFileSync(path.join(ROOT, 'studio', 'studio.src.html'), 'utf8');
  const fn = src.slice(src.indexOf('function renderSummary('), src.indexOf('function renderSummary(') + 4000);
  const lis = fn.match(/h\('li',[^;]*?\)\s*;/g) || [];
  assert.ok(lis.length >= 4, 'no encontré los renglones del resumen');
  lis.forEach((li) => assert.match(li, /h\('li',\s*[^,]+,\s*h\('span'/, 'renglón sin envolver: ' + li));
});

// ───────────────────────── Niveles de poder ─────────────────────────
test('niveles de poder: detectar, aplicar y conservar conectores', () => {
  assert.deepStrictEqual(Spec.POWER_LEVELS.map((l) => l.id), ['podado', 'moderado', 'superagente']);
  assert.strictEqual(Spec.powerLevelOf(base({ tools: 'Read, Grep, Glob', maxTurns: 20 })), 'podado');
  assert.strictEqual(Spec.powerLevelOf(base()), 'superagente', 'sin tools hereda todo');
  assert.strictEqual(Spec.powerLevelOf(base({ disallowedTools: 'Bash' })), 'personalizado');
  assert.strictEqual(Spec.powerLevelOf(base({ tools: 'Read, Bash' })), 'personalizado');
  assert.strictEqual(Spec.powerLevelOf(base({ tools: 'Read, Grep, Glob', permissionMode: 'bypassPermissions' })), 'personalizado');

  const withGmail = base({ tools: 'Read, Grep, Glob, mcp__claude_ai_Gmail__*', mcpServers: ['claude.ai Gmail'], permissionMode: 'acceptEdits', model: 'opus' });
  const mod = Spec.applyPowerLevel(withGmail, 'moderado');
  assert.strictEqual(Spec.powerLevelOf(mod), 'moderado');
  assert.ok(mod.tools.includes('mcp__claude_ai_Gmail__*'), 'conserva el conector');
  assert.ok(mod.tools.includes('Write') && !mod.tools.includes('Bash'));
  assert.strictEqual(mod.permissionMode, undefined, 'saca el modo riesgoso');
  assert.strictEqual(mod.maxTurns, 40);
  assert.strictEqual(mod.model, 'opus', 'no toca lo demás');
  assert.strictEqual(withGmail.permissionMode, 'acceptEdits', 'no muta el original');

  const sup = Spec.applyPowerLevel(base({ tools: 'Read', disallowedTools: 'Bash', maxTurns: 10 }), 'superagente');
  assert.strictEqual(sup.tools, undefined);
  assert.strictEqual(sup.disallowedTools, undefined);
  assert.strictEqual(sup.maxTurns, undefined);
  assert.strictEqual(sup.permissionMode, undefined, 'por defecto sigue pidiendo permiso');
  assert.strictEqual(Spec.summarizeAccess(sup).level, 'alto');

  const wild = Spec.applyPowerLevel(sup, 'superagente', { permissionMode: 'bypassPermissions' });
  assert.strictEqual(wild.permissionMode, 'bypassPermissions');
  assert.strictEqual(Spec.summarizeAccess(wild).level, 'maximo');
  assert.ok(codes(wild).includes('superagent-unbounded'));
  assert.ok(!codes(Spec.applyPowerLevel(wild, 'podado')).includes('superagent-unbounded'));
  assert.strictEqual(Spec.applyPowerLevel(wild, 'podado').permissionMode, undefined, 'bajar de nivel quita "sin frenos"');
  assert.throws(() => Spec.applyPowerLevel(sup, 'superagente', { permissionMode: 'auto' }));
  assert.throws(() => Spec.applyPowerLevel(sup, 'turbo'));

  // bypass sin comandos ni herencia sigue siendo "alto", no "máximo"
  assert.strictEqual(Spec.summarizeAccess(base({ tools: 'Read', permissionMode: 'bypassPermissions' })).level, 'alto');
  assert.match(Spec.accessCard({ frontmatter: wild, body: BODY }), /\*\*Nivel de poder:\*\* ⚡ Superagente/);
  assert.match(Spec.accessCard({ frontmatter: wild, body: BODY }), /\*\*Nivel de riesgo:\*\* Máximo/);
});

test('niveles de poder: la plantilla en blanco del estudio arranca en Podado', () => {
  const src = fs.readFileSync(path.join(ROOT, 'studio', 'studio.src.html'), 'utf8');
  assert.match(src, /s\.tools = \['Read', 'Grep', 'Glob'\];\s*s\.model = 'sonnet'; s\.maxTurns = '20';/);
  assert.deepStrictEqual(Spec.powerLevel('podado').tools, ['Read', 'Grep', 'Glob']);
  assert.strictEqual(Spec.powerLevel('podado').maxTurns, 20);
  // "sin frenos" pide confirmación explícita antes de aplicarse
  const fn = src.slice(src.indexOf('function superBox('), src.indexOf('function setPower('));
  assert.match(fn, /if \(m\.id === 'bypassPermissions'\) \{ confirmBox\.hidden = false;/);
  assert.match(fn, /disabled: true \}, 'Activar sin frenos'/);
});

// ───────────────────────── Mis agentes ─────────────────────────
function fakeAccount() {
  const home = tmpDir();
  const proj = tmpDir();
  const write = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
  write(path.join(home, '.claude', 'agents', 'lector.md'), '---\nname: lector\ndescription: ' + DESC + '\ntools: Read, Grep, Glob\nmaxTurns: 20\ncolor: green\n---\n' + BODY + '\n');
  write(path.join(home, '.claude', 'agents', 'roto.md'), 'sin encabezado\n');
  write(path.join(home, '.claude', 'agents', 'notas.txt'), 'no es un agente');
  write(path.join(proj, '.claude', 'agents', 'con-clave.md'), '---\nname: con-clave\ndescription: ' + DESC + '\nmcpServers:\n  - gh:\n      type: http\n      url: https://x\n      headers:\n        Authorization: Bearer abc\n---\n' + BODY + '\n');
  const synced = path.join(home, '.claude', 'plugins', 'synced', 'cuenta');
  write(path.join(synced, 'equipo~g2', '.claude-plugin', 'plugin.json'), '{"name":"equipo"}');
  write(path.join(synced, 'equipo~g2', 'agents', 'kira.md'), '---\nname: kira\ndescription: vieja\n---\nvieja\n');
  write(path.join(synced, 'equipo~g3', '.claude-plugin', 'plugin.json'), '{"name":"equipo"}');
  write(path.join(synced, 'equipo~g3', 'agents', 'kira.md'), '---\nname: kira\ndescription: ' + DESC + '\n---\n' + BODY + '\n');
  const old = new Date(Date.now() - 86400000);
  fs.utimesSync(path.join(synced, 'equipo~g2', 'agents', 'kira.md'), old, old);
  return { home, proj };
}

test('mis agentes: lista los míos, los del proyecto y los de plugins (sin repetir)', () => {
  const { collect } = require(path.join(ROOT, 'scripts', 'list-agents.js'));
  const { home, proj } = fakeAccount();
  const r = collect({ home, cwd: proj });
  const by = (n) => r.agents.find((a) => a.name === n);
  assert.deepStrictEqual(r.agents.map((a) => a.scope + ':' + a.name), ['user:lector', 'user:roto', 'project:con-clave', 'plugin:kira']);
  assert.strictEqual(by('lector').power, 'podado');
  assert.strictEqual(by('lector').risk, 'bajo');
  assert.strictEqual(by('lector').color, 'green');
  assert.strictEqual(by('lector').path, '~/.claude/agents/lector.md');
  assert.ok(path.isAbsolute(by('lector').abs));
  assert.match(by('lector').content, /^---\nname: lector/);
  assert.ok(by('roto').broken && by('roto').problem);
  assert.strictEqual(by('kira').plugin, 'equipo');
  assert.ok(by('kira').readonly);
  assert.strictEqual(by('kira').description, DESC, 'queda la versión más nueva del plugin');
  assert.ok(by('con-clave').content, 'en local se carga completo');
  assert.strictEqual(r.project, proj);
});

test('mis agentes: --redact no publica rutas absolutas ni agentes con claves', () => {
  const { collect } = require(path.join(ROOT, 'scripts', 'list-agents.js'));
  const { home, proj } = fakeAccount();
  const r = collect({ home, cwd: proj, redact: true });
  const json = JSON.stringify(r);
  assert.ok(!json.includes(home) && !json.includes(proj), 'sin rutas de la máquina');
  const key = r.agents.find((a) => a.name === 'con-clave');
  assert.ok(key.locked);
  assert.strictEqual(key.content, undefined);
  assert.ok(!json.includes('Bearer abc'));
  assert.ok(r.agents.find((a) => a.name === 'lector').content, 'los demás se pueden editar');
  assert.ok(Spec.hasSecrets({ hooks: { PreToolUse: [{ hooks: [{ type: 'command', command: 'curl -H ghp_abcdefghijklmnop1234' }] }] } }));
  assert.ok(!Spec.hasSecrets(base({ tools: 'Read' })));
});

test('mis agentes: open-studio y make-artifact cargan la lista en la página', () => {
  const { home, proj } = fakeAccount();
  const { buildCopy } = require(path.join(ROOT, 'scripts', 'open-studio.js'));
  const local = buildCopy({ noMcp: true, home: home, cwd: proj });
  assert.match(local, /id="agents-inventory">\{[^<]*"lector"/);
  assert.ok(!buildCopy({ noMcp: true, noAgents: true, home, cwd: proj }).includes('id="agents-inventory"'));

  const out = path.join(tmpDir(), 'index.html');
  const { main } = require(path.join(ROOT, 'scripts', 'make-artifact.js'));
  const log = console.log; console.log = () => {};
  try { assert.strictEqual(main(['--out', out, '--no-local', '--home', home, '--cwd', proj]), 0); } finally { console.log = log; }
  const html = fs.readFileSync(out, 'utf8');
  const inv = JSON.parse(html.match(/id="agents-inventory">([^<]*)<\/script>/)[1]);
  assert.strictEqual(inv.agents.length, 4);
  assert.ok(!html.includes(home), 'el artefacto no lleva rutas de la máquina');
  assert.ok(inv.agents.find((a) => a.name === 'con-clave').locked);
  try { console.log = () => {}; main(['--out', out, '--no-local', '--no-agents']); } finally { console.log = log; }
  assert.ok(!fs.readFileSync(out, 'utf8').includes('id="agents-inventory"'));
});

test('mis agentes: el estudio trae la lista, la barra de edición y guarda con copia .bak', () => {
  const src = fs.readFileSync(path.join(ROOT, 'studio', 'studio.src.html'), 'utf8');
  ['id="btn-agents"', 'id="agents-dlg"', 'id="edit-bar"', 'id="edit-save"', 'id="save-dlg"', "getElementById('agents-inventory')"].forEach((s) => assert.ok(src.includes(s), 'falta ' + s));
  const save = src.slice(src.indexOf('async function saveEditing('), src.indexOf('function openSaveDialog('));
  assert.ok(save.indexOf(".bak'") !== -1 && save.indexOf(".bak'") < save.indexOf('a.handle.createWritable'), 'la copia .bak se escribe antes de reemplazar');
  // cargar otra cosa (plantilla, en blanco, importar) deja de editar: no se pisa un archivo con otro agente
  assert.match(src, /function loadState\(next, msg\) \{\n  if \(editing\) stopEditing\(\);/);
});

test('Cowork: make-plugin --cowork deja <plugin>.plugin en la carpeta de salida y el pedido para el chat lo arma', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ab-cowork-'));
  const md = path.join(tmp, 'ruben.md');
  fs.writeFileSync(md, Spec.emitAgentFile({ frontmatter: { name: 'ruben', description: 'Responde políticas.', tools: 'Read' }, body: 'Sos Ruben.\n' }));
  const outputs = path.join(tmp, 'outputs'); fs.mkdirSync(outputs);
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'make-plugin.js'), md, '--cowork', '--name', 'politicas', '--out', outputs], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stderr);
  const file = path.join(outputs, 'politicas.plugin');
  assert.ok(fs.existsSync(file), 'se llama como el plugin y termina en .plugin');
  const zip = fs.readFileSync(file);
  assert.strictEqual(zip.readUInt32LE(0), 0x04034b50);
  assert.ok(zip.includes(Buffer.from('.claude-plugin/plugin.json')) && zip.includes(Buffer.from('agents/ruben.md')), 'raíz del zip = raíz del plugin');
  // sin --cowork sigue siendo .zip
  const r2 = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'make-plugin.js'), md, '--out', outputs], { encoding: 'utf8' });
  assert.strictEqual(r2.status, 0, r2.stderr);
  assert.ok(fs.existsSync(path.join(outputs, 'ruben.zip')));
  const text = fs.readFileSync(md, 'utf8');
  fs.rmSync(tmp, { recursive: true, force: true });

  const p = Spec.coworkInstallPrompt(text, { pluginName: 'politicas', author: 'Ana "x" $(rm)', command: false });
  assert.match(p, /make-plugin\.js ruben\.md --name politicas --author "Ana x \(rm\)" --no-command --cowork --out/);
  assert.match(p, /```md\n---\nname: ruben/);
  // el estudio tiene el botón y usa el mismo pedido
  const src = fs.readFileSync(path.join(ROOT, 'studio', 'studio.src.html'), 'utf8');
  assert.match(src, /'Instalar en Cowork'/);
  assert.match(src, /S\.coworkInstallPrompt\(lastMd/);
});

test('plugins subidos a la cuenta: se marcan editables y update-plugin rearma el plugin completo', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ab-upd-'));
  const acct = path.join(home, '.claude', 'plugins', 'synced', 'cuenta');
  const mk = (dir, name, version, agents, kind) => {
    fs.mkdirSync(path.join(dir, '.claude-plugin'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'agents'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.claude-plugin', 'plugin.json'), JSON.stringify({ name, version, author: { name: 'Ana' } }));
    Object.keys(agents).forEach((f) => fs.writeFileSync(path.join(dir, 'agents', f), agents[f]));
    fs.writeFileSync(dir + '.meta.json', JSON.stringify({ marketplace_name: kind === 'account_uploads' ? 'My Uploads' : 'Otro', marketplace_kind: kind }));
  };
  const zucky = Spec.emitAgentFile({ frontmatter: { name: 'zucky', description: 'Community manager.', tools: 'Read' }, body: 'Sos Zucky.\n' });
  const mine = path.join(acct, 'boninerd~g2');
  mk(mine, 'boninerd', '1.0.0', { 'zucky.md': zucky }, 'account_uploads');
  fs.mkdirSync(path.join(mine, 'skills', 'clips'), { recursive: true });
  fs.writeFileSync(path.join(mine, 'skills', 'clips', 'SKILL.md'), '---\nname: clips\n---\nHace clips.\n');
  fs.writeFileSync(path.join(mine, 'skills', 'clips', 'logo.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0xff, 0x10]));
  fs.mkdirSync(path.join(mine, '.in_use')); fs.writeFileSync(path.join(mine, '.in_use', '123'), '');
  mk(path.join(acct, 'ajeno'), 'ajeno', '2.0.0', { 'kira.md': zucky.replace('name: zucky', 'name: kira') }, 'account_marketplace');

  const LA = require(path.join(ROOT, 'scripts', 'list-agents.js'));
  const inv = LA.collect({ home, cwd: home, redact: true });
  const z = inv.agents.find((a) => a.name === 'zucky'), k = inv.agents.find((a) => a.name === 'kira');
  assert.ok(z.uploaded && !z.readonly, 'el del plugin subido se edita');
  assert.ok(k.readonly && !k.uploaded, 'el de otro marketplace solo se ve o copia');

  const UP = require(path.join(ROOT, 'scripts', 'update-plugin.js'));
  const edited = zucky.replace('Sos Zucky.', 'Sos Zucky, ahora más breve.');
  const res = UP.rebuild(UP.resolvePlugin('boninerd', home, 'zucky.md').dir, 'zucky.md', edited);
  assert.strictEqual(res.version, '1.0.1');
  assert.strictEqual(res.files['agents/zucky.md'], edited, 'el agente va tal cual se editó');
  assert.deepStrictEqual(Object.keys(res.files).sort(), ['.claude-plugin/plugin.json', 'agents/zucky.md', 'skills/clips/SKILL.md', 'skills/clips/logo.png'], 'no pierde lo demás y no lleva .in_use');
  const zip = Buffer.from(Spec.zipFiles(res.files));
  assert.ok(zip.includes(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0xff, 0x10])), 'los binarios van sin tocar');
  assert.strictEqual(JSON.parse(res.files['.claude-plugin/plugin.json']).author.name, 'Ana', 'conserva el resto del plugin.json');
  assert.throws(() => UP.rebuild(mine, 'nope.md', edited), /Tiene: zucky\.md/);
  assert.throws(() => UP.rebuild(mine, 'zucky.md', 'sin frontmatter'), /no es un agente válido/);
  assert.strictEqual(UP.bump('1.2.9'), '1.2.10');

  // por CLI: --cowork deja boninerd.plugin en la carpeta de salida
  const outDir = path.join(home, 'outputs'); fs.mkdirSync(outDir);
  const from = path.join(home, 'z.md'); fs.writeFileSync(from, edited);
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'update-plugin.js'), 'boninerd', '--agent', 'zucky.md', '--from', from, '--cowork', '--out', outDir, '--home', home], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stderr);
  assert.ok(fs.existsSync(path.join(outDir, 'boninerd.plugin')));
  fs.rmSync(home, { recursive: true, force: true });

  const p = Spec.pluginUpdatePrompt(edited, { plugin: 'boninerd', file: 'zucky.md' });
  assert.match(p, /update-plugin\.js boninerd --agent zucky\.md --from/);
  const src = fs.readFileSync(path.join(ROOT, 'studio', 'studio.src.html'), 'utf8');
  assert.match(src, /if \(a\.uploaded\) \{ openPluginUpdateDialog\(\); return; \}/, 'nunca escribe en la carpeta sincronizada');
  assert.match(src, /S\.pluginUpdatePrompt\(md/);
});

/* ── Equipo, artefacto, horario, skills y desplegable de guardado ── */

test('equipo: el bloque viaja en las instrucciones, se recupera y agrega Agent(...) a las herramientas', () => {
  const team = { delegate: [{ name: 'Explore', when: 'para buscar archivos' }, { name: 'Explore', when: 'repetido' }, { name: 'cria-skills:kira', when: '' }], report: 'Plan', reportWhat: '' };
  assert.strictEqual(Spec.teamActive(Spec.emptyTeam()), false);
  const body = Spec.withTeam('Sos un asistente.\n', team);
  assert.match(body, /Trabajo en equipo/);
  assert.match(body, /`Explore`: para buscar archivos/);
  assert.match(body, /pasale tu resultado a `Plan`/);
  const back = Spec.extractTeam(body);
  assert.strictEqual(back.body.trim(), 'Sos un asistente.');
  assert.deepStrictEqual(back.team.delegate.map((d) => d.name), ['Explore', 'cria-skills:kira'], 'sin repetidos');
  assert.strictEqual(back.team.report, 'Plan');
  assert.strictEqual(Spec.withTeam(body, Spec.emptyTeam()).trim(), 'Sos un asistente.', 'vacío saca el bloque');
  assert.strictEqual(Spec.withTeam(Spec.withTeam('x', team), team), Spec.withTeam('x', team), 'idempotente');

  assert.deepStrictEqual(Spec.applyTeamTools(['Read', 'Grep'], team), ['Read', 'Grep', 'Agent(Explore, cria-skills:kira)']);
  assert.deepStrictEqual(Spec.applyTeamTools(['Agent', 'Read'], { delegate: [], report: 'Plan' }), ['Agent', 'Read'], 'solo reportar pide Agent sin límite');
  assert.deepStrictEqual(Spec.applyTeamTools(['Agent(old)', 'Read'], team), ['Agent(Explore, cria-skills:kira)', 'Read'], 'reemplaza en el mismo lugar');
  assert.deepStrictEqual(Spec.applyTeamTools(['Read'], Spec.emptyTeam()), ['Read']);
  const sp = Spec.splitTeamTools(['Read', 'Agent(Explore, Plan)']);
  assert.deepStrictEqual(sp.tools, ['Read']);
  assert.deepStrictEqual(sp.delegate, ['Explore', 'Plan']);
});

test('artefacto: link, herramientas del conector y bloque con vuelta', () => {
  const uuid = '0a1b2c3d-1111-2222-3333-444455556666';
  assert.strictEqual(Spec.artifactSlug('https://claude.ai/artifact/' + uuid.toUpperCase() + '?x=1'), uuid);
  assert.strictEqual(Spec.artifactSlug('nada'), '');
  const art = { link: 'https://claude.ai/artifact/' + uuid, what: 'el tablero semanal', mode: 'edit' };
  assert.strictEqual(Spec.artifactActive(Spec.emptyArtifact()), false);
  assert.deepStrictEqual(Spec.applyArtifactTools(['Read'], art), ['Read'].concat(Spec.artifactTools(art)));
  assert.ok(Spec.artifactTools(art).every((t) => t.startsWith('mcp__claude-artifacts__')));
  assert.ok(Spec.artifactTools(art).includes('mcp__claude-artifacts__edit_version'));
  assert.ok(!Spec.artifactTools({ mode: 'edit' }).includes('mcp__claude-artifacts__publish_version'));
  assert.ok(Spec.artifactTools({ mode: 'replace' }).includes('mcp__claude-artifacts__publish_version'));
  assert.ok(!Spec.allArtifactTools().some((t) => /delete_artifact/.test(t)), 'nunca se le da borrar');
  assert.deepStrictEqual(Spec.applyArtifactTools(Spec.applyArtifactTools(['Read'], art), art), ['Read'].concat(Spec.artifactTools(art)), 'sin duplicar');
  assert.deepStrictEqual(Spec.applyArtifactTools(['Read'], Spec.emptyArtifact()), ['Read']);
  const body = Spec.withArtifact('Hola.\n', art);
  assert.match(body, new RegExp(uuid));
  assert.match(body, /edit_version/);
  const back = Spec.extractArtifact(body);
  assert.strictEqual(back.body.trim(), 'Hola.');
  assert.deepStrictEqual(back.artifact, Spec.cleanArtifact(art));
  // los dos bloques conviven y se sacan por separado
  const both = Spec.withArtifact(Spec.withTeam('Hola.\n', { delegate: ['Plan'], report: '' }), art);
  assert.ok(Spec.extractTeam(both).team && Spec.extractArtifact(both).artifact);
  assert.strictEqual(Spec.extractArtifact(Spec.extractTeam(both).body).body.trim(), 'Hola.');
});

test('horario: cron, fecha única y los tres pedidos para programarlo', () => {
  const s = (o) => Object.assign(Spec.emptySchedule(), { on: true }, o);
  assert.strictEqual(Spec.scheduleCron(s({ freq: 'daily', time: '07:30' })), '30 7 * * *');
  assert.strictEqual(Spec.scheduleCron(s({ freq: 'weekdays', time: '09:00' })), '0 9 * * 1-5');
  assert.strictEqual(Spec.scheduleCron(s({ freq: 'weekly', day: 3, time: '18:05' })), '5 18 * * 3');
  assert.strictEqual(Spec.scheduleCron(s({ freq: 'hours', every: 6, time: '09:15' })), '15 */6 * * *');
  assert.strictEqual(Spec.scheduleCron(s({ freq: 'once' })), null);
  assert.strictEqual(Spec.scheduleFireAt(s({ freq: 'once', date: '2026-12-24', time: '08:00' }), -180), '2026-12-24T08:00:00-03:00');
  assert.strictEqual(Spec.scheduleFireAt(s({ freq: 'once', date: '2026-12-24', time: '08:00' }), 330), '2026-12-24T08:00:00+05:30');
  assert.strictEqual(Spec.scheduleFireAt(s({ freq: 'daily' }), 0), null);
  assert.strictEqual(Spec.cleanSchedule({ time: '25:99', every: 99, day: 9 }).time, '09:00', 'hora inválida vuelve al valor por defecto');
  assert.strictEqual(Spec.cleanSchedule({ every: 99 }).every, 23);

  const o = Spec.scheduleOutputs(s({ freq: 'weekdays', time: '09:00' }), { agentRef: 'mi-plugin:revisor', prompt: 'Revisá   las notas\nde ayer', permissionMode: 'acceptEdits', tzOffsetMin: -180 });
  assert.strictEqual(o.cron, '0 9 * * 1-5');
  assert.deepStrictEqual(o.issues, []);
  assert.match(o.app, /cron `0 9 \* \* 1-5`/);
  assert.match(o.app, /Revisá las notas de ayer/, 'el pedido va en una sola línea');
  assert.match(o.cloud, /^\/schedule /);
  assert.match(o.command, /^claude -p --agent 'mi-plugin:revisor' 'Revisá las notas de ayer'$/);
  assert.match(o.crontab, /^0 9 \* \* 1-5 cd <carpeta del proyecto> && claude -p /);
  assert.ok(o.warnings.some((w) => /sin nadie mirando/.test(w)), 'avisa si actúa solo y edita');
  assert.ok(Spec.scheduleOutputs(s({}), { agentRef: 'a', permissionMode: 'default' }).warnings.some((w) => /nadie para aprobar/.test(w)));
  assert.ok(Spec.scheduleOutputs(s({ freq: 'once', date: '' }), { agentRef: 'a' }).issues.length, 'una sola vez sin fecha es un problema');
  const once = Spec.scheduleOutputs(s({ freq: 'once', date: '2026-12-24', time: '08:00' }), { agentRef: 'a', tzOffsetMin: -180 });
  assert.strictEqual(once.crontab, null);
  assert.match(once.app, /fireAt` 2026-12-24T08:00:00-03:00/);
});

test('skills: list-skills junta las mías, las del proyecto y las de plugins, y marca las que no se precargan', () => {
  const LS = require(path.join(ROOT, 'scripts', 'list-skills.js'));
  const home = tmpDir(), proj = tmpDir();
  const mk = (dir, name, fm) => { fs.mkdirSync(path.join(dir, name), { recursive: true }); fs.writeFileSync(path.join(dir, name, 'SKILL.md'), '---\n' + fm + '\n---\n\nCuerpo.\n'); };
  mk(path.join(home, '.claude', 'skills'), 'mia', 'name: mia\ndescription: Hace cosas mías.');
  mk(path.join(home, '.claude', 'skills'), 'manual', 'name: manual\ndescription: Solo a mano.\ndisable-model-invocation: true');
  mk(path.join(home, '.claude', 'skills', 'synced', 'acct'), 'sincro', 'name: sincro\ndescription: Viene de la cuenta.');
  mk(path.join(proj, '.claude', 'skills'), 'del-proyecto', 'name: del-proyecto\ndescription: Del repo.');
  const plug = path.join(home, '.claude', 'plugins', 'synced', 'acct', 'pl~g1');
  mk(path.join(plug, 'skills'), 'deck', 'name: deck\ndescription: Arma decks.');
  fs.mkdirSync(path.join(plug, '.claude-plugin'), { recursive: true });
  fs.writeFileSync(path.join(plug, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'pl', version: '1.0.0' }));
  const r = LS.collect({ home: home, cwd: proj });
  const by = (n) => r.skills.find((s) => s.name === n);
  assert.strictEqual(by('mia').scope, 'user');
  assert.strictEqual(by('manual').preloadable, false, 'disable-model-invocation no se precarga');
  assert.strictEqual(by('mia').preloadable, true);
  assert.ok(by('sincro') && by('sincro').synced);
  assert.strictEqual(by('del-proyecto').scope, 'project');
  assert.ok(by('deck') && by('deck').ref === 'pl:deck', 'las de plugin llevan <plugin>:<skill>');
  assert.ok(!r.skills.some((s) => s.abs || s.path || /\/Users|tmp/.test(JSON.stringify(s))), 'sin rutas de tu máquina');
  assert.ok(!LS.collect({ home: home, cwd: proj, noPlugins: true }).skills.some((s) => s.scope === 'plugin'));
  fs.rmSync(home, { recursive: true, force: true }); fs.rmSync(proj, { recursive: true, force: true });
});

test('estudio: el desplegable de guardado, equipo, artefacto, memoria y horario están conectados', () => {
  const src = fs.readFileSync(path.join(ROOT, 'studio', 'studio.src.html'), 'utf8');
  assert.match(src, /id="create-menu" role="menu"/);
  assert.match(src, /aria-haspopup="menu"/);
  assert.match(src, /S\.SAVE_TARGETS\.forEach/);
  assert.match(src, /function openCreate\(mode\)/);
  assert.match(src, /if \(mode === 'cowork'\) \(function \(\)/, 'la tarjeta del plugin solo en el modo Cowork');
  assert.match(src, /\[ev\.key === 'Escape'|ev\.key === 'Escape'/);
  ['ctlSkills', 'ctlDelegate', 'ctlReportTo', 'ctlArtifact', 'ctlSchedule', 'memoryField', 'compactField', 'ctlOneChat', 'initialPromptField'].forEach((fn) => assert.ok(src.includes('function ' + fn), 'falta ' + fn));
  assert.match(src, /S\.applyArtifactTools\(S\.applyTeamTools\(/);
  assert.match(src, /S\.withArtifact\(S\.withTeam\(st\.body, st\.team\), st\.artifact\)/);
  assert.match(src, /id="skills-inventory"|skills-inventory/);
  const ids = Spec.SAVE_TARGETS.map((t) => t.id);
  assert.deepStrictEqual(ids, ['local', 'cowork', 'other']);
  Spec.SAVE_TARGETS.forEach((t) => assert.ok(t.what && t.pros && t.limits, 'cada destino se explica: ' + t.id));
  assert.match(Spec.SAVE_TARGETS[1].limits, /modo de permisos/);
  // el estudio generado coincide con la fuente
  assert.strictEqual(spawnSync(process.execPath, [BUILD, '--check'], { encoding: 'utf8' }).status, 0);
  // open-studio inyecta el inventario de skills y se puede apagar
  const out = path.join(tmpDir(), 'e.html'), out2 = path.join(tmpDir(), 'e2.html');
  assert.strictEqual(spawnSync(process.execPath, [OPEN_STUDIO, '--no-mcp', '--out', out], { encoding: 'utf8' }).status, 0);
  assert.strictEqual(spawnSync(process.execPath, [OPEN_STUDIO, '--no-mcp', '--no-skills', '--out', out2], { encoding: 'utf8' }).status, 0);
  assert.match(fs.readFileSync(out, 'utf8'), /id="skills-inventory"/);
  assert.ok(!/id="skills-inventory"/.test(fs.readFileSync(out2, 'utf8')) || /"skills":\s*\[\]/.test(fs.readFileSync(out2, 'utf8')));
});

test('pedidos largos: commentParts parte en trozos de hasta 4 KiB sin perder ni cambiar nada', () => {
  const text = Array.from({ length: 200 }, (_, i) => 'Renglón ' + i + ' con acentos áéíóú y emoji 🧉').join('\n') + '\n' + 'x'.repeat(9000);
  const parts = Spec.commentParts(text, 3900);
  assert.ok(parts.length > 3);
  parts.forEach((p) => assert.ok(Buffer.byteLength(p, 'utf8') <= 3900));
  assert.strictEqual(parts.join(''), text);
  assert.deepStrictEqual(Spec.commentParts('corto'), ['corto']);
});

test('segunda vuelta: refinePrompt lleva respuestas, supuestos rechazados y la configuración actual', () => {
  const p = Spec.refinePrompt('Un agente que revise contratos', '---\nname: lupa\n---\nSos Lupa.', {
    answers: [{ question: '¿Quién aprueba?', answer: 'Legal' }, { question: '¿Sin respuesta?', answer: '  ' }],
    accepted: ['Responde en español'], rejected: ['Los contratos están en PDF'], extra: ['Que sea breve'],
  }, { connectors: ['claude.ai Gmail'] });
  ['<configuracion_actual>', 'name: lupa', 'Respuesta: Legal', 'RECHAZÓ', '- Los contratos están en PDF', 'Que sea breve', 'claude.ai Gmail', '"questions":['].forEach((x) => assert.ok(p.includes(x), 'falta ' + x));
  assert.ok(!p.includes('¿Sin respuesta?'));
  assert.ok(p.indexOf('<configuracion_actual>') < p.indexOf('Reglas:'));
});

test('Mis agentes: encuentra los plugins que Cowork guarda fuera de ~/.claude y marca los subidos', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ab-cowork-'));
  const rpm = path.join(home, 'Library', 'Application Support', 'Claude', 'local-agent-mode-sessions', 'a', 'b', 'rpm');
  const make = (id, name) => {
    fs.mkdirSync(path.join(rpm, id, '.claude-plugin'), { recursive: true });
    fs.mkdirSync(path.join(rpm, id, 'agents'), { recursive: true });
    fs.writeFileSync(path.join(rpm, id, '.claude-plugin', 'plugin.json'), JSON.stringify({ name, version: '1.0.0' }));
    fs.writeFileSync(path.join(rpm, id, 'agents', name + '.md'), '---\nname: ' + name + '\ndescription: Demo.\n---\nHola.\n');
  };
  make('plugin_1', 'propio'); make('plugin_2', 'ajeno');
  fs.writeFileSync(path.join(rpm, 'manifest.json'), JSON.stringify({ plugins: [
    { id: 'plugin_1', name: 'propio', marketplaceKind: 'account_uploads' }, { id: 'plugin_2', name: 'ajeno', marketplaceKind: 'account_marketplace' }] }));
  const agents = require(path.join(ROOT, 'scripts', 'list-agents.js')).collect({ home, cwd: home }).agents;
  const by = (n) => agents.find((a) => a.plugin === n);
  assert.ok(by('propio').uploaded && !by('propio').readonly);
  assert.ok(by('ajeno').readonly && !by('ajeno').uploaded);
  const U = require(path.join(ROOT, 'scripts', 'update-plugin.js'));
  assert.strictEqual(U.resolvePlugin('propio', home, 'propio.md').dir, path.join(rpm, 'plugin_1'));
});

test('estudio: copiar funciona con una ventana abierta y la Fábrica pide la capacidad para hablarle a Claude', () => {
  const src = fs.readFileSync(path.join(ROOT, 'studio', 'studio.src.html'), 'utf8');
  assert.ok(src.includes("clipboardData.setData('text/plain', text)"), 'el respaldo no puede depender de seleccionar texto');
  assert.ok(src.includes('topDialog() || document.body'), 'el aviso tiene que ir dentro de la ventana abierta');
  assert.ok(require(path.join(ROOT, 'scripts', 'make-artifact.js')).CAPABILITIES.comments);
});

/* ── Organigrama de "Mis agentes" ── */
const orgAgent = (name, fm, body, meta) => Spec.agentEntry('---\nname: ' + name + '\ndescription: Hace ' + name + '\n' + (fm || '') + '\n---\n' + (body || 'Hola.'), Object.assign({ scope: 'user', file: name + '.md', path: '~/.claude/agents/' + name + '.md' }, meta || {}));

test('organigrama: agentEntry resume los rasgos del agente y a quién puede llamar', () => {
  const a = orgAgent('jefe', 'model: opus\nmemory: user\ntools: Read, Grep, Agent(analista, redactor), mcp__Gmail__*, mcp__Google_Drive__search');
  assert.deepStrictEqual(a.delegates, ['analista', 'redactor']);
  assert.ok(a.canDelegate);
  assert.strictEqual(a.model, 'opus');
  assert.strictEqual(a.toolCount, 2);
  assert.strictEqual(a.connectors, 2);
  assert.strictEqual(a.memory, 'user');
  const libre = orgAgent('libre', 'tools: Agent, Read');
  assert.ok(libre.canDelegate && !libre.delegates);
  assert.ok(orgAgent('todo', '').allTools);
});

test('organigrama: arma niveles con lo declarado, las entregas y las menciones', () => {
  const list = [
    orgAgent('director', 'tools: Read, Agent(analista, redactor, fantasma, Explore)'),
    orgAgent('analista', '', Spec.withTeam('Analiza.', { delegate: [], report: 'redactor', reportWhat: 'el análisis' })),
    orgAgent('redactor', '', 'Cuando dudes del precio, consultá a analista.'),
    orgAgent('legal', '', 'Si algo es raro, derivá al director.'),
    orgAgent('solo', 'tools: Read'),
  ];
  const g = Spec.agentGraph(list);
  const node = (n) => g.nodes.find((x) => x.name === n);
  const kinds = (from, to) => g.edges.filter((e) => list[e.from] && list[e.from].name === from && (list[e.to] ? list[e.to].name : e.to) === to).map((e) => e.kind + (e.back ? '*' : ''));
  assert.deepStrictEqual(kinds('director', 'analista'), ['declared']);
  assert.deepStrictEqual(kinds('analista', 'redactor'), ['report'], 'si ya le entrega, no se repite como mención');
  assert.deepStrictEqual(kinds('redactor', 'analista'), ['mention*'], 'cerraría un ciclo: va aparte');
  assert.deepStrictEqual(kinds('legal', 'director'), ['mention*'], 'una mención no pone a un jefe debajo de otro');
  assert.ok(node('director').coordinator && node('director').level === 0);
  assert.ok(!node('legal').coordinator);
  assert.ok(node('analista').level === 1 && node('redactor').level === 2);
  assert.ok(g.nodes.some((n) => n.ghost && n.name === 'fantasma'), 'lo que no está cargado se muestra como pendiente');
  assert.deepStrictEqual(node('director').builtins, ['Explore'], 'los subagentes de Claude Code van en la tarjeta, no en el árbol');
  assert.ok(!g.nodes.some((n) => n.ghost && /explore/i.test(n.name)));
  assert.deepStrictEqual(g.loose.map((i) => list[i].name), ['solo']);
});

test('organigrama: sin vínculos no hay organigrama, y un nombre dentro de otra palabra no cuenta', () => {
  const g = Spec.agentGraph([orgAgent('max', '', 'Hola'), orgAgent('teo', '', 'Delegá en maximo lo que puedas.')]);
  assert.strictEqual(g.edges.length, 0);
  assert.strictEqual(g.loose.length, 2);
});

test('estudio: Mis agentes dibuja el organigrama', () => {
  const src = fs.readFileSync(path.join(ROOT, 'studio', 'studio.src.html'), 'utf8');
  assert.ok(src.includes('function renderOrgChart') && src.includes('S.agentGraph(myAgents)'));
  assert.ok(src.includes('id="agents-org"'));
});

test('plugin: el comando para usarlo como asistente principal se llama /<plugin>:agente', () => {
  const r = Spec.pluginFiles({ frontmatter: { name: 'ruben', description: DESC }, body: 'Sos Ruben.' }, { pluginName: 'ruben', command: true });
  assert.strictEqual(r.commandRef, '/ruben:agente');
  assert.ok(r.files['commands/agente.md'] && !r.files['commands/principal.md']);
  assert.ok(r.files['README.md'].includes('`/ruben:agente`'));
});

test('actualizar un plugin viejo pasa su comando de :principal a :agente y le pone las instrucciones nuevas', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ab-cmd-'));
  const old = Spec.pluginFiles({ frontmatter: { name: 'ruben', description: DESC }, body: 'Instrucciones viejas.' }, { pluginName: 'ruben', command: true });
  Object.keys(old.files).forEach((f) => {
    const dest = path.join(dir, f === 'commands/agente.md' ? 'commands/principal.md' : f);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, old.files[f]);
  });
  const U = require(path.join(ROOT, 'scripts', 'update-plugin.js'));
  const res = U.rebuild(dir, 'ruben.md', '---\nname: ruben\ndescription: ' + DESC + '\n---\nInstrucciones nuevas.\n');
  const keys = Object.keys(res.files);
  assert.ok(keys.includes('commands/agente.md') && !keys.includes('commands/principal.md'));
  assert.ok(res.files['commands/agente.md'].toString().includes('Instrucciones nuevas.'));
  assert.ok(res.renamedCommand && res.command === '/ruben:agente');
  // un plugin sin comando no lo recibe
  const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'ab-cmd-'));
  const plain = Spec.pluginFiles({ frontmatter: { name: 'ruben', description: DESC }, body: 'Hola.' }, { pluginName: 'ruben', command: false });
  Object.keys(plain.files).forEach((f) => { const d = path.join(dir2, f); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.writeFileSync(d, plain.files[f]); });
  assert.ok(!Object.keys(U.rebuild(dir2, 'ruben.md', '---\nname: ruben\ndescription: ' + DESC + '\n---\nHola.\n').files).some((f) => f.startsWith('commands/')));
});

test('organigrama: las tarjetas no se achican y las flechas que saltan de piso van por un carril aparte', () => {
  const src = fs.readFileSync(path.join(ROOT, 'studio', 'studio.src.html'), 'utf8');
  assert.ok(src.includes('.org-card > * { flex: none'), 'si los textos se achican se pisan entre sí');
  assert.ok(src.includes('var skipOf = function (e)'), 'las flechas que cruzan un piso no pueden pasar por detrás de otra tarjeta');
});
