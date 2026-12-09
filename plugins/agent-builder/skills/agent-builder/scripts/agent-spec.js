/*
 * agent-spec.js — fuente única de verdad sobre el frontmatter de un subagente de Claude Code.
 *
 * Se usa en dos lados (UMD, sin dependencias):
 *   - Node:    const AgentSpec = require('./agent-spec.js')   (validate-agent.js, tests)
 *   - Browser: <script> inline dentro de studio/agent-studio.html (global AgentSpec)
 *
 * Fuente: https://code.claude.com/docs/en/sub-agents.md  ("Frontmatter reference").
 * Snapshot de la doc: 2026-12-03. Si la doc cambia, actualizar FIELDS / listas y
 * reference/frontmatter.md, y correr `node --test` dentro de la skill.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AgentSpec = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DOCS = {
    url: 'https://code.claude.com/docs/en/sub-agents.md',
    snapshot: '2026-12-03',
  };

  // ───────────────────────── Valores permitidos ─────────────────────────
  const COLORS = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'cyan'];
  const MODEL_ALIASES = ['sonnet', 'opus', 'haiku', 'fable'];
  const PERMISSION_MODES = ['default', 'acceptEdits', 'auto', 'dontAsk', 'bypassPermissions', 'plan', 'manual'];
  const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];
  const MEMORY_SCOPES = ['user', 'project', 'local'];
  const ISOLATIONS = ['worktree'];
  const HOOK_EVENTS = ['PreToolUse', 'PostToolUse', 'Stop'];
  const MCP_TYPES = ['stdio', 'http', 'sse', 'ws'];
  const CACHE_TTLS = ['5m', '1h'];
  const SCOPES = ['project', 'user', 'plugin', 'cli', 'managed'];

  // Orden canónico = orden de la tabla "Frontmatter reference" de la doc.
  const FIELD_ORDER = [
    'name', 'description', 'tools', 'disallowedTools', 'model', 'permissionMode',
    'maxTurns', 'autoCompactWindow', 'skills', 'mcpServers', 'hooks', 'memory',
    'background', 'omitClaudeMd', 'effort', 'isolation', 'color', 'initialPrompt',
    'experimental',
  ];

  const FIELDS = [
    { key: 'name', required: true, type: 'string', group: 'identidad',
      summary: 'Identificador único (máx. 256 caracteres). No puede empezar con "-" ni contener ":". Los hooks lo reciben como agent_type.',
      whenOmitted: 'El archivo se trata como documentación: NO se carga como agente.' },
    { key: 'description', required: true, type: 'string', group: 'identidad',
      summary: 'Cuándo debe delegar Claude en este agente. Es lo que decide el ruteo automático.',
      whenOmitted: 'Con name pero sin description, Claude Code omite el archivo.' },
    { key: 'tools', type: 'list', group: 'capacidades',
      summary: 'Herramientas permitidas (CSV o lista YAML). Admite mcp__servidor__* y Agent(tipo1, tipo2).',
      whenOmitted: 'Hereda todas las herramientas disponibles para subagentes (incluidas las MCP).' },
    { key: 'disallowedTools', type: 'list', group: 'capacidades',
      summary: 'Herramientas a quitar de las heredadas o de la lista. Un specifier como Bash(git push *) quita la herramienta entera.',
      whenOmitted: 'No se quita ninguna herramienta.' },
    { key: 'model', type: 'string', group: 'cerebro',
      summary: 'Alias (sonnet, opus, haiku, fable), ID completo (claude-opus-5-5) o inherit.',
      whenOmitted: 'Orden de resolución: parámetro de la invocación, CLAUDE_CODE_SUBAGENT_MODEL, modelo de la conversación.' },
    { key: 'permissionMode', type: 'enum', group: 'ejecucion', ignoredIn: ['plugin'],
      summary: 'default | acceptEdits | auto | dontAsk | bypassPermissions | plan (manual = default). La sesión principal puede pisarlo.',
      whenOmitted: 'Hereda el modo de permisos de la conversación principal.' },
    { key: 'maxTurns', type: 'integer', group: 'cerebro',
      summary: 'Máximo de turnos agénticos. Al llegar, devuelve el resultado marcado como parcial y Claude puede reanudarlo.',
      whenOmitted: 'Sin límite de turnos.' },
    { key: 'autoCompactWindow', type: 'integer', group: 'cerebro', since: '2.1.296',
      summary: 'Baja la ventana de auto-compactación a un número de tokens (mínimo 100000).',
      whenOmitted: 'Ventana de auto-compactación por defecto.' },
    { key: 'skills', type: 'list', group: 'conocimiento',
      summary: 'Skills que se inyectan completas en el contexto al arrancar (hasta 32 nombres distintos).',
      whenOmitted: 'No precarga ninguna (igual puede invocar skills con la herramienta Skill).' },
    { key: 'mcpServers', type: 'list', group: 'conexiones', ignoredIn: ['plugin'],
      summary: 'Servidores MCP extra: nombre de uno ya configurado, o definición inline { nombre: config }.',
      whenOmitted: 'Solo los servidores MCP heredados de la sesión.' },
    { key: 'hooks', type: 'map', group: 'conexiones', ignoredIn: ['plugin'],
      summary: 'Hooks de ciclo de vida que corren solo mientras este agente está activo (PreToolUse, PostToolUse, Stop).',
      whenOmitted: 'Sin hooks propios (los de settings.json siguen aplicando).' },
    { key: 'memory', type: 'enum', group: 'conocimiento',
      summary: 'Memoria persistente entre conversaciones: user, project o local. Agrega Read/Write/Edit a sus herramientas.',
      whenOmitted: 'Sin memoria persistente.' },
    { key: 'background', type: 'boolean', group: 'ejecucion',
      summary: 'true = siempre en segundo plano, aunque Claude pida esperarlo.',
      whenOmitted: 'Los subagentes personalizados que lanza Claude ya arrancan en segundo plano por defecto.' },
    { key: 'omitClaudeMd', type: 'boolean', group: 'ejecucion', since: '2.1.271',
      summary: 'true = arranca sin los CLAUDE.md de usuario, proyecto y local (los de política administrada sí cargan).',
      whenOmitted: 'Carga los CLAUDE.md.' },
    { key: 'effort', type: 'enum', group: 'cerebro',
      summary: 'low | medium | high | xhigh | max. Los niveles disponibles dependen del modelo.',
      whenOmitted: 'Hereda el esfuerzo de la sesión (o el del agente que lo lanzó).' },
    { key: 'isolation', type: 'enum', group: 'ejecucion',
      summary: 'worktree = corre en un git worktree temporal (copia aislada del repo).',
      whenOmitted: 'Trabaja en el mismo checkout que la sesión.' },
    { key: 'color', type: 'enum', group: 'identidad', ignoredIn: ['cli'],
      summary: 'Color en la lista de tareas y el transcript: red, blue, green, yellow, purple, orange, pink, cyan.',
      whenOmitted: 'Sin color asignado.' },
    { key: 'initialPrompt', type: 'string', group: 'conocimiento', ignoredIn: ['plugin'],
      summary: 'Primer turno auto-enviado. Solo aplica cuando el agente corre como agente principal (--agent o setting agent).',
      whenOmitted: 'No se envía ningún primer turno.' },
    { key: 'experimental', type: 'map', group: 'avanzado', ignoredIn: ['cli'], since: '2.1.248',
      summary: 'Opciones experimentales. Solo existe cacheTtl: 5m o 1h (TTL del prompt cache).',
      whenOmitted: 'TTL de cache por defecto.' },
  ];

  // ───────────────────────── Herramientas ─────────────────────────
  // Herramientas built-in documentadas (tools-reference). `stripped` = Claude Code las quita siempre de los subagentes.
  const TOOLS = [
    { name: 'Read', cat: 'read' }, { name: 'Grep', cat: 'read' }, { name: 'Glob', cat: 'read' }, { name: 'LSP', cat: 'read' },
    { name: 'Edit', cat: 'write' }, { name: 'Write', cat: 'write' }, { name: 'NotebookEdit', cat: 'write' },
    { name: 'Bash', cat: 'shell' }, { name: 'PowerShell', cat: 'shell' }, { name: 'Monitor', cat: 'shell' },
    { name: 'WebFetch', cat: 'web' }, { name: 'WebSearch', cat: 'web' },
    { name: 'Agent', cat: 'delegate' }, { name: 'SendMessage', cat: 'delegate' }, { name: 'ListAgents', cat: 'delegate' },
    { name: 'Skill', cat: 'other' }, { name: 'ToolSearch', cat: 'other' }, { name: 'Artifact', cat: 'other' },
    { name: 'TaskCreate', cat: 'tasks' }, { name: 'TaskGet', cat: 'tasks' }, { name: 'TaskList', cat: 'tasks' },
    { name: 'TaskUpdate', cat: 'tasks' }, { name: 'TaskStop', cat: 'tasks' }, { name: 'TodoWrite', cat: 'tasks' },
    { name: 'CronCreate', cat: 'other' }, { name: 'CronDelete', cat: 'other' }, { name: 'CronList', cat: 'other' },
    { name: 'EnterWorktree', cat: 'other' }, { name: 'ExitWorktree', cat: 'other' },
    { name: 'ListMcpResourcesTool', cat: 'mcp' }, { name: 'ReadMcpResourceTool', cat: 'mcp' },
    { name: 'ListPlugins', cat: 'other' }, { name: 'ListSkills', cat: 'other' }, { name: 'SearchPlugins', cat: 'other' },
    { name: 'SearchSkills', cat: 'other' }, { name: 'SuggestPluginInstall', cat: 'other' }, { name: 'SuggestSkills', cat: 'other' },
    { name: 'PushNotification', cat: 'other' }, { name: 'RemoteTrigger', cat: 'other' }, { name: 'REPL', cat: 'other' },
    { name: 'ReportFindings', cat: 'other' }, { name: 'SendFeedback', cat: 'other' }, { name: 'SendUserFile', cat: 'other' },
    { name: 'ShareOnboardingGuide', cat: 'other' }, { name: 'SubagentHandback', cat: 'other' },
    // Siempre removidas de los subagentes aunque estén en `tools`:
    { name: 'AskUserQuestion', cat: 'other', stripped: true }, { name: 'EndConversation', cat: 'other', stripped: true },
    { name: 'EnterPlanMode', cat: 'other', stripped: true }, { name: 'ExitPlanMode', cat: 'other', stripped: true },
    { name: 'propose_skills', cat: 'other', stripped: true }, { name: 'ScheduleWakeup', cat: 'other', stripped: true },
    { name: 'WaitForMcpServers', cat: 'other', stripped: true }, { name: 'Workflow', cat: 'other', stripped: true },
  ];
  const TOOL_BY_NAME = {};
  TOOLS.forEach(function (t) { TOOL_BY_NAME[t.name] = t; });
  TOOL_BY_NAME.Task = { name: 'Task', cat: 'delegate', alias: 'Agent' }; // alias histórico (v2.1.63)

  /** Parte "base" de una entrada de tools: "Agent(a, b)" → "Agent", "Bash(git *)" → "Bash". */
  function toolBase(entry) {
    const i = String(entry).indexOf('(');
    return (i === -1 ? String(entry) : String(entry).slice(0, i)).trim();
  }

  function toolCategory(entry) {
    const base = toolBase(entry);
    if (/^mcp__/.test(base)) return 'mcp';
    const t = TOOL_BY_NAME[base];
    return t ? t.cat : null;
  }

  /** "Read, Grep, Agent(a, b)" o ['Read', 'Grep'] → ['Read','Grep','Agent(a, b)'] */
  function parseToolList(value) {
    if (value === undefined || value === null) return [];
    if (Array.isArray(value)) return value.map(function (v) { return String(v).trim(); }).filter(Boolean);
    const out = [];
    let depth = 0, cur = '';
    String(value).split('').forEach(function (ch) {
      if (ch === '(') depth++;
      if (ch === ')') depth = Math.max(0, depth - 1);
      if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
    });
    out.push(cur.trim());
    return out.filter(Boolean);
  }

  // ───────────────────────── YAML (subconjunto) ─────────────────────────
  // Cubre lo que usan los frontmatter de agentes: mapas, listas, escalares, comillas,
  // flow [a, b] / {a: 1}, bloques | y >, comentarios. NO soporta anchors, tags ni documentos múltiples.
  // Para YAML exótico, confirmar con `claude plugin validate <carpeta agents>`.

  class YamlError extends Error {
    constructor(message, line) {
      super(line ? 'línea ' + line + ': ' + message : message);
      this.line = line || null;
    }
  }

  function plain(str) {
    if (str === '' || str === '~' || /^null$/i.test(str)) return null;
    if (/^(true|false)$/i.test(str)) return str.toLowerCase() === 'true';
    if (/^[-+]?\d+$/.test(str)) return parseInt(str, 10);
    if (/^[-+]?(\d*\.\d+|\d+\.\d*)([eE][-+]?\d+)?$/.test(str)) return parseFloat(str);
    return str;
  }

  function stripComment(s) {
    let inS = false, inD = false, prev = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (inD) { if (c === '\\') i++; else if (c === '"') inD = false; continue; }
      if (inS) { if (c === "'") { if (s[i + 1] === "'") i++; else inS = false; } continue; }
      const opens = prev === '' || ':[{,-'.indexOf(prev) !== -1;
      if (c === '"' && opens) inD = true;
      else if (c === "'" && opens) inS = true;
      else if (c === '#' && (i === 0 || /\s/.test(s[i - 1]))) return s.slice(0, i);
      if (c !== ' ' && c !== '\t') prev = c;
    }
    return s;
  }

  /** Lee un string entre comillas desde `p`. Devuelve {value, pos}; `pos` queda justo después de la comilla de cierre. */
  function readQuoted(s, p) {
    const q = s[p];
    let out = '';
    for (let i = p + 1; i < s.length; i++) {
      const c = s[i];
      if (q === '"' && c === '\\') {
        const n = s[++i];
        if (n === 'n') out += '\n';
        else if (n === 't') out += '\t';
        else if (n === 'r') out += '\r';
        else if (n === '0') out += '\0';
        else if (n === 'u') { out += String.fromCharCode(parseInt(s.slice(i + 1, i + 5), 16)); i += 4; }
        else if (n === 'x') { out += String.fromCharCode(parseInt(s.slice(i + 1, i + 3), 16)); i += 2; }
        else out += n === undefined ? '' : n;
      } else if (q === "'" && c === "'") {
        if (s[i + 1] === "'") { out += "'"; i++; } else return { value: out, pos: i + 1 };
      } else if (q === '"' && c === '"') {
        return { value: out, pos: i + 1 };
      } else out += c;
    }
    return null; // sin cerrar
  }

  function skipWs(s, p) { while (p < s.length && /\s/.test(s[p])) p++; return p; }

  function parseFlowNode(s, p, inMapKey) {
    p = skipWs(s, p);
    const c = s[p];
    if (c === '[') {
      const arr = [];
      p = skipWs(s, p + 1);
      while (s[p] !== ']') {
        if (p >= s.length) throw new YamlError('lista [..] sin cerrar');
        const r = parseFlowNode(s, p, false);
        arr.push(r.value);
        p = skipWs(s, r.pos);
        if (s[p] === ',') p = skipWs(s, p + 1);
        else if (s[p] !== ']') throw new YamlError('se esperaba "," o "]" en la lista');
      }
      return { value: arr, pos: p + 1 };
    }
    if (c === '{') {
      const obj = {};
      p = skipWs(s, p + 1);
      while (s[p] !== '}') {
        if (p >= s.length) throw new YamlError('mapa {..} sin cerrar');
        const k = parseFlowNode(s, p, true);
        p = skipWs(s, k.pos);
        let v = null;
        if (s[p] === ':') {
          const r = parseFlowNode(s, p + 1, false);
          v = r.value; p = skipWs(s, r.pos);
        }
        obj[String(k.value)] = v;
        if (s[p] === ',') p = skipWs(s, p + 1);
        else if (s[p] !== '}') throw new YamlError('se esperaba "," o "}" en el mapa');
      }
      return { value: obj, pos: p + 1 };
    }
    if (c === '"' || c === "'") {
      const r = readQuoted(s, p);
      if (!r) throw new YamlError('texto entre comillas sin cerrar');
      return r;
    }
    let j = p;
    while (j < s.length && ',]}'.indexOf(s[j]) === -1 && !(inMapKey && s[j] === ':' && (s[j + 1] === ' ' || j + 1 === s.length))) j++;
    return { value: plain(s.slice(p, j).trim()), pos: j };
  }

  function flowBalanced(s) {
    let depth = 0, inD = false, inS = false;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (inD) { if (c === '\\') i++; else if (c === '"') inD = false; continue; }
      if (inS) { if (c === "'") inS = false; continue; }
      if (c === '"') inD = true;
      else if (c === "'" && /[\[{,:\s]/.test(s[i - 1] || ' ')) inS = true;
      else if (c === '[' || c === '{') depth++;
      else if (c === ']' || c === '}') depth--;
    }
    return depth <= 0 && !inD && !inS;
  }

  /** Devuelve {key, rest} si `s` tiene forma "clave: valor"; si no, null. */
  function splitKeyValue(s) {
    if (!s || s[0] === '[' || s[0] === '{' || /^-(\s|$)/.test(s)) return null;
    if (s[0] === '"' || s[0] === "'") {
      const r = readQuoted(s, 0);
      if (!r) return null;
      let i = r.pos;
      while (s[i] === ' ') i++;
      if (s[i] !== ':' || (i + 1 < s.length && s[i + 1] !== ' ')) return null;
      return { key: r.value, rest: s.slice(i + 1).trim() };
    }
    for (let i = 0; i < s.length; i++) {
      if (s[i] === ':' && (i === s.length - 1 || s[i + 1] === ' ')) {
        const key = s.slice(0, i).trim();
        if (!key) return null;
        return { key: key, rest: s.slice(i + 1).trim() };
      }
    }
    return null;
  }

  function parseYaml(text) {
    const lines = String(text).replace(/\r\n?/g, '\n').split('\n');
    let i = 0;
    const dupKeys = [];

    function info(idx) {
      const raw = lines[idx];
      const t = raw.trim();
      if (t === '' || t[0] === '#') return null;
      if (/^\t/.test(raw)) throw new YamlError('las tabulaciones no son válidas para indentar en YAML', idx + 1);
      const indent = raw.match(/^ */)[0].length;
      return { indent: indent, content: stripComment(raw.slice(indent)).trimEnd() };
    }
    function next() { // avanza hasta la próxima línea con contenido; devuelve su info o null
      while (i < lines.length) { const x = info(i); if (x) return x; i++; }
      return null;
    }

    function readBlockScalar(header, parentIndent) {
      const m = /^([|>])([+-]?)(\d?)$/.exec(header);
      const folded = m[1] === '>', chomp = m[2];
      const collected = [];
      let blockIndent = null;
      i++;
      while (i < lines.length) {
        const raw = lines[i];
        if (raw.trim() === '') { collected.push(''); i++; continue; }
        const ind = raw.match(/^ */)[0].length;
        if (ind <= parentIndent) break;
        if (blockIndent === null) blockIndent = ind;
        collected.push(raw.slice(Math.min(ind, blockIndent)));
        i++;
      }
      while (collected.length && collected[collected.length - 1] === '') collected.pop();
      let value;
      if (folded) {
        value = collected.reduce(function (acc, l, idx) {
          if (idx === 0) return l;
          const prev = collected[idx - 1];
          if (l === '') return acc + '\n';
          return acc + (prev === '' || acc.endsWith('\n') ? '' : ' ') + l;
        }, '');
      } else value = collected.join('\n');
      if (chomp !== '-') value += '\n';
      return value;
    }

    function gather(text, parentIndent) {
      // Une líneas siguientes cuando un string entre comillas o un flow [..] quedó abierto,
      // o cuando un escalar plano continúa en líneas más indentadas.
      i++;
      if (text[0] === '"' || text[0] === "'") {
        let acc = text;
        while (!readQuoted(acc, 0) && i < lines.length) { acc += ' ' + lines[i].trim(); i++; }
        return acc;
      }
      if (text[0] === '[' || text[0] === '{') {
        let acc = text;
        while (!flowBalanced(acc) && i < lines.length) { acc += ' ' + stripComment(lines[i]).trim(); i++; }
        return acc;
      }
      let acc = text;
      for (;;) {
        const nx = next();
        if (!nx || nx.indent <= parentIndent || splitKeyValue(nx.content) || /^-(\s|$)/.test(nx.content)) break;
        acc += ' ' + nx.content; i++;
      }
      return acc;
    }

    function scalarFrom(text, lineNo) {
      if (text[0] === '"' || text[0] === "'") {
        const r = readQuoted(text, 0);
        if (!r) throw new YamlError('texto entre comillas sin cerrar', lineNo);
        if (text.slice(r.pos).trim() !== '') throw new YamlError('texto inesperado después de las comillas', lineNo);
        return r.value;
      }
      if (text[0] === '[' || text[0] === '{') {
        let r;
        try { r = parseFlowNode(text, 0, false); } catch (e) { throw new YamlError(e.message, lineNo); }
        if (text.slice(r.pos).trim() !== '') throw new YamlError('texto inesperado después de la colección', lineNo);
        return r.value;
      }
      if (/^[&*!]/.test(text)) throw new YamlError('anchors, alias y tags no están soportados', lineNo);
      return plain(text);
    }

    function parseBlock(indent) {
      const nx = next();
      if (!nx || nx.indent < indent) return null;
      if (/^-(\s|$)/.test(nx.content)) return parseSeq(nx.indent);
      return parseMap(nx.indent);
    }

    function valueAfterKey(rest, indent, lineNo) {
      if (rest === '') {
        i++;
        const nx = next();
        if (nx && (nx.indent > indent || (nx.indent === indent && /^-(\s|$)/.test(nx.content)))) return parseBlock(nx.indent);
        return null;
      }
      if (/^[|>][+-]?\d?$/.test(rest)) return readBlockScalar(rest, indent);
      return scalarFrom(gather(rest, indent), lineNo);
    }

    function parseMap(indent) {
      const map = {};
      for (;;) {
        const nx = next();
        if (!nx || nx.indent < indent) break;
        if (nx.indent > indent) throw new YamlError('indentación inesperada', i + 1);
        if (/^-(\s|$)/.test(nx.content)) break;
        const kv = splitKeyValue(nx.content);
        if (!kv) throw new YamlError('se esperaba "clave: valor"', i + 1);
        if (Object.prototype.hasOwnProperty.call(map, kv.key)) dupKeys.push(kv.key);
        const lineNo = i + 1;
        map[kv.key] = valueAfterKey(kv.rest, indent, lineNo);
      }
      return map;
    }

    function parseSeq(indent) {
      const arr = [];
      for (;;) {
        const nx = next();
        if (!nx || nx.indent !== indent || !/^-(\s|$)/.test(nx.content)) break;
        const lineNo = i + 1;
        const after = nx.content.replace(/^-\s*/, '');
        if (after === '') {
          i++;
          const n2 = next();
          arr.push(n2 && n2.indent > indent ? parseBlock(n2.indent) : null);
          continue;
        }
        if (splitKeyValue(after) || /^-(\s|$)/.test(after)) {
          // "- clave: valor" → el contenido pasa a ser un bloque indentado en la columna del contenido
          const col = lines[i].indexOf(after, indent + 1);
          lines[i] = ' '.repeat(col) + lines[i].slice(col);
          arr.push(parseBlock(col));
          continue;
        }
        arr.push(scalarFrom(gather(after, indent), lineNo));
      }
      return arr;
    }

    const first = next();
    if (!first) return { value: {}, dupKeys: dupKeys };
    const value = parseBlock(first.indent);
    const rest = next();
    if (rest) throw new YamlError('contenido inesperado', i + 1);
    return { value: value === null ? {} : value, dupKeys: dupKeys };
  }

  // ───────────────────────── YAML: emisión ─────────────────────────
  function needsQuotes(s) {
    if (s === '') return true;
    if (/^\s|\s$/.test(s)) return true;
    if (/^[?:,\[\]{}#&*!|>'"%@`]/.test(s)) return true;
    if (/^-(\s|$)/.test(s)) return true;
    if (/:(\s|$)/.test(s) || /\s#/.test(s)) return true;
    if (/^(true|false|null|~|yes|no|on|off)$/i.test(s)) return true;
    if (/^[-+]?(\d[\d_]*(\.\d*)?|\.\d+)([eE][-+]?\d+)?$/.test(s) || /^0x[0-9a-f]+$/i.test(s)) return true;
    if (/[\n\r\t]/.test(s)) return true;
    return false;
  }

  function emitScalar(v) {
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'boolean' || typeof v === 'number') return String(v);
    const s = String(v);
    return needsQuotes(s) ? JSON.stringify(s) : s;
  }

  function emitKey(k) {
    return /^[A-Za-z_][\w.\-]*$/.test(k) ? k : JSON.stringify(k);
  }

  function emitEntry(k, v, indent, out) {
    const pad = ' '.repeat(indent), key = emitKey(k);
    if (Array.isArray(v)) {
      if (!v.length) { out.push(pad + key + ': []'); return; }
      out.push(pad + key + ':');
      emitSeq(v, indent + 2, out);
    } else if (v && typeof v === 'object') {
      if (!Object.keys(v).length) { out.push(pad + key + ': {}'); return; }
      out.push(pad + key + ':');
      emitMap(v, indent + 2, out);
    } else if (typeof v === 'string' && v.indexOf('\n') !== -1 && !/^\s/.test(v)) {
      out.push(pad + key + ': ' + (v.slice(-1) === '\n' ? '|' : '|-'));
      v.replace(/\n$/, '').split('\n').forEach(function (l) { out.push(l === '' ? '' : pad + '  ' + l); });
    } else {
      out.push(pad + key + ': ' + emitScalar(v));
    }
  }

  function emitMap(obj, indent, out) {
    Object.keys(obj).forEach(function (k) { if (obj[k] !== undefined) emitEntry(k, obj[k], indent, out); });
  }

  function emitSeq(arr, indent, out) {
    const pad = ' '.repeat(indent);
    arr.forEach(function (item) {
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        if (!Object.keys(item).length) { out.push(pad + '- {}'); return; }
        const sub = [];
        emitMap(item, indent + 2, sub);
        sub[0] = pad + '- ' + sub[0].slice(indent + 2);
        sub.forEach(function (l) { out.push(l); });
      } else if (Array.isArray(item)) {
        out.push(pad + '-');
        emitSeq(item, indent + 2, out);
      } else out.push(pad + '- ' + emitScalar(item));
    });
  }

  /** Ordena las claves según FIELD_ORDER; las desconocidas van al final (se conservan). */
  function orderFrontmatter(fm) {
    const out = {};
    FIELD_ORDER.forEach(function (k) { if (fm[k] !== undefined && fm[k] !== null) out[k] = fm[k]; });
    Object.keys(fm).forEach(function (k) { if (!(k in out) && fm[k] !== undefined) out[k] = fm[k]; });
    return out;
  }

  /** `tools`/`disallowedTools` se escriben como CSV (como en la doc); el resto se emite tal cual. */
  function emitFrontmatter(fm) {
    const o = orderFrontmatter(fm);
    ['tools', 'disallowedTools'].forEach(function (k) {
      if (Array.isArray(o[k])) o[k] = o[k].join(', ');
    });
    const out = [];
    emitMap(o, 0, out);
    return out.join('\n');
  }

  function emitAgentFile(agent) {
    const body = String(agent.body || '').replace(/^\s*\n/, '').replace(/\s+$/, '');
    return '---\n' + emitFrontmatter(agent.frontmatter || {}) + '\n---\n\n' + body + '\n';
  }

  // ───────────────────────── Archivo .md ─────────────────────────
  /** Separa frontmatter y cuerpo. Devuelve { frontmatter|null, body, dupKeys, issues[] }. */
  function parseAgentFile(text) {
    const src = String(text).replace(/^﻿/, '').replace(/\r\n?/g, '\n');
    const lines = src.split('\n');
    const issues = [];
    if (lines[0].trimEnd() !== '---') {
      issues.push({ level: 'error', field: null, code: 'no-frontmatter',
        message: 'La primera línea del archivo debe ser "---". Sin eso Claude Code lo trata como documentación, no como agente.' });
      return { frontmatter: null, body: src, dupKeys: [], issues: issues };
    }
    let end = -1;
    for (let n = 1; n < lines.length; n++) { if (lines[n].trimEnd() === '---') { end = n; break; } }
    if (end === -1) {
      issues.push({ level: 'error', field: null, code: 'frontmatter-unclosed',
        message: 'Falta el "---" que cierra el frontmatter.' });
      return { frontmatter: null, body: src, dupKeys: [], issues: issues };
    }
    const body = lines.slice(end + 1).join('\n').replace(/^\n+/, '').replace(/\s+$/, '');
    let parsed;
    try {
      parsed = parseYaml(lines.slice(1, end).join('\n'));
    } catch (e) {
      issues.push({ level: 'error', field: null, code: 'yaml-parse',
        message: 'El YAML no se puede leer (' + e.message + '). Claude Code descarta el archivo entero si no parsea.' });
      return { frontmatter: null, body: body, dupKeys: [], issues: issues };
    }
    if (!parsed.value || typeof parsed.value !== 'object' || Array.isArray(parsed.value)) {
      issues.push({ level: 'error', field: null, code: 'yaml-not-map', message: 'El frontmatter debe ser un mapa "clave: valor".' });
      return { frontmatter: null, body: body, dupKeys: [], issues: issues };
    }
    parsed.dupKeys.forEach(function (k) {
      issues.push({ level: 'warn', field: k, code: 'duplicate-key', message: 'La clave "' + k + '" está repetida; solo cuenta una.' });
    });
    return { frontmatter: parsed.value, body: body, dupKeys: parsed.dupKeys, issues: issues };
  }

  // ───────────────────────── Validación ─────────────────────────
  function levenshtein(a, b) {
    const m = [];
    for (let i = 0; i <= a.length; i++) m[i] = [i];
    for (let j = 1; j <= b.length; j++) m[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
    }
    return m[a.length][b.length];
  }

  function suggest(word, candidates) {
    const norm = function (s) { return String(s).toLowerCase().replace(/[_\-\s]/g, ''); };
    const w = norm(word);
    let best = null, bestD = 3;
    candidates.forEach(function (c) {
      if (norm(c) === w) { best = c; bestD = 0; return; }
      const d = levenshtein(w, norm(c));
      if (d < bestD) { best = c; bestD = d; }
    });
    return best;
  }

  const isStr = function (v) { return typeof v === 'string'; };
  const isInt = function (v) { return typeof v === 'number' && isFinite(v) && Math.floor(v) === v; };
  const isObj = function (v) { return v && typeof v === 'object' && !Array.isArray(v); };

  /**
   * validate({ frontmatter, body }, { scope })  → [{ level: 'error'|'warn'|'info', field, code, message }]
   * scope: project | user | plugin | cli | managed  (cambia qué campos se ignoran).
   */
  function validate(agent, opts) {
    const scope = (opts && opts.scope) || 'project';
    const fm = (agent && agent.frontmatter) || {};
    const body = agent && agent.body != null ? String(agent.body) : '';
    const out = [];
    const add = function (level, field, code, message) { out.push({ level: level, field: field, code: code, message: message }); };
    const has = function (k) { return fm[k] !== undefined && fm[k] !== null; };

    // Campos desconocidos: Claude Code los ignora sin avisar.
    Object.keys(fm).forEach(function (k) {
      if (FIELD_ORDER.indexOf(k) === -1) {
        const s = suggest(k, FIELD_ORDER);
        add('warn', k, 'unknown-field', 'Campo "' + k + '" no reconocido: Claude Code lo ignora sin avisar.' + (s ? ' ¿Quisiste decir "' + s + '"?' : ''));
      }
    });

    // name
    if (!has('name')) {
      add('error', 'name', 'name-missing', 'Falta "name": sin él el archivo se trata como documentación y no se carga como agente.');
    } else if (!isStr(fm.name) || fm.name.trim() === '') {
      add('error', 'name', 'name-type', '"name" debe ser texto no vacío.');
    } else {
      const n = fm.name;
      if (n.length > 256) add('error', 'name', 'name-length', '"name" supera los 256 caracteres.');
      if (n[0] === '-') add('error', 'name', 'name-dash', '"name" no puede empezar con "-".');
      if (n.indexOf(':') !== -1) add('error', 'name', 'name-colon', '"name" no puede contener ":" (reservado para identificadores de plugins).');
      if (!/^[a-z0-9][a-z0-9_-]*$/.test(n) && n.indexOf(':') === -1 && n[0] !== '-') {
        add('warn', 'name', 'name-style', 'Convención: minúsculas, números y guiones (ej. code-reviewer). Con espacios o mayúsculas es más difícil de invocar con @-mention.');
      }
    }

    // description
    if (!has('description')) {
      add('error', 'description', 'description-missing', 'Falta "description": con name pero sin description Claude Code omite el archivo.');
    } else if (!isStr(fm.description) || fm.description.trim() === '') {
      add('error', 'description', 'description-type', '"description" debe ser texto no vacío.');
    } else {
      const d = fm.description;
      if (d.length < 40) add('warn', 'description', 'description-short', 'Descripción muy corta: Claude decide cuándo delegar leyéndola. Contá qué hace y cuándo usarlo.');
      if (!/(use proactively|use (it |this )?(immediately|when|after|before|for)|cuándo|cuando|usar|usá|usalo|proactiv)/i.test(d)) {
        add('info', 'description', 'description-no-trigger', 'Tip: sumá una frase de disparo ("Use proactively after code changes…") para que Claude delegue solo.');
      }
      if (d.length > 600) add('info', 'description', 'description-long', 'Descripción larga: todas las descripciones juntas cuentan contra un presupuesto de 15.000 tokens.');
    }

    // tools / disallowedTools
    const tools = has('tools') ? parseToolList(fm.tools) : null;
    const denied = has('disallowedTools') ? parseToolList(fm.disallowedTools) : [];
    if (tools === null) {
      add('info', 'tools', 'tools-inherit-all', 'Sin "tools" el agente hereda TODAS las herramientas (Bash, Write, MCP…). Principio de mínimo privilegio: listá solo las necesarias.');
    } else if (tools.length === 0) {
      add('error', 'tools', 'tools-empty', '"tools" está vacío: no resuelve a ninguna herramienta y el agente normalmente falla al lanzarse.');
    } else {
      const seen = {};
      let resolved = 0;
      tools.forEach(function (entry) {
        const base = toolBase(entry);
        if (seen[entry]) add('info', 'tools', 'tool-dup', '"' + entry + '" está repetida.');
        seen[entry] = true;
        const t = TOOL_BY_NAME[base];
        if (/^mcp__/.test(base)) { resolved++; return; }
        if (!t) {
          const s = suggest(base, TOOLS.map(function (x) { return x.name; }));
          add('warn', 'tools', 'tool-unknown', 'Herramienta desconocida "' + entry + '" (los nombres distinguen mayúsculas).' + (s ? ' ¿Quisiste decir "' + s + '"?' : ''));
          return;
        }
        resolved++;
        if (t.stripped) add('warn', 'tools', 'tool-stripped', '"' + base + '" se quita siempre de los subagentes, aunque la listes.');
        if (base === 'Skill') add('warn', 'tools', 'tool-skill', 'Para precargar skills usá el campo "skills", no la herramienta Skill.');
        if (/^(Agent|Task)$/.test(base) && entry.indexOf('(') !== -1) {
          add('info', 'tools', 'tool-agent-allowlist', 'Agent(tipo, …) solo restringe a qué subagentes puede llamar un agente que corre como hilo principal (claude --agent). Dentro de un subagente se ignora la lista.');
        }
      });
      if (resolved === 0) add('error', 'tools', 'tools-none-resolve', 'Ninguna entrada de "tools" resuelve a una herramienta: el agente normalmente falla al lanzarse.');
      const hasBash = tools.some(function (e) { return /^(Bash|PowerShell)$/.test(toolBase(e)); });
      const hasWrite = tools.some(function (e) { return /^(Edit|Write|NotebookEdit)$/.test(toolBase(e)); });
      if (hasBash && !hasWrite) add('info', 'tools', 'bash-can-write', 'Con Bash el agente igual puede modificar archivos aunque no tenga Edit/Write. Para solo lectura real sumá un hook PreToolUse o sacá Bash.');
    }
    if (has('disallowedTools')) {
      denied.forEach(function (e) {
        if (e.indexOf('(') !== -1 && !/^mcp__/.test(e)) add('warn', 'disallowedTools', 'disallowed-specifier', '"' + e + '" quita la herramienta ENTERA, no solo ese patrón. Para bloquear comandos puntuales usá una regla permissions.deny en settings.');
        if (tools && tools.indexOf(e) !== -1) add('warn', 'disallowedTools', 'tool-conflict', '"' + e + '" está en tools y en disallowedTools: se elimina.');
      });
    }

    // model
    if (has('model')) {
      const m = fm.model;
      if (!isStr(m)) add('error', 'model', 'model-type', '"model" debe ser texto (alias, ID completo o inherit).');
      else if (MODEL_ALIASES.indexOf(m) === -1 && m !== 'inherit' && !/^claude-[a-z0-9][a-z0-9.\-]*(\[[0-9a-z]+\])?$/i.test(m)) {
        add('warn', 'model', 'model-unknown', '"' + m + '" no parece un alias (' + MODEL_ALIASES.join(', ') + '), "inherit" ni un ID completo (claude-…).');
      }
    }

    // permissionMode
    if (has('permissionMode')) {
      const p = fm.permissionMode;
      if (PERMISSION_MODES.indexOf(p) === -1) {
        add('error', 'permissionMode', 'permission-invalid', '"permissionMode" debe ser uno de: ' + PERMISSION_MODES.join(', ') + '.');
      } else {
        if (p === 'bypassPermissions') {
          add('warn', 'permissionMode', 'permission-bypass', 'bypassPermissions saltea los permisos y solo se respeta si la sesión principal ya está en ese modo. Úsalo solo en entornos controlados.');
          if (!has('tools')) add('warn', 'permissionMode', 'superagent-unbounded', 'Acceso completo (sin lista de herramientas) y sin pedir permiso: es un superagente sin frenos. Puede ejecutar comandos, borrar archivos y usar todos los conectores sin avisar.');
        }
        else add('info', 'permissionMode', 'permission-overridden', 'Si la conversación principal está en bypassPermissions, acceptEdits o auto, el agente usa ese modo y este valor se ignora. En plan, siempre queda en plan.');
        if (p === 'plan' && tools && tools.some(function (e) { return /^(Edit|Write|NotebookEdit)$/.test(toolBase(e)); })) {
          add('info', 'permissionMode', 'plan-with-write', 'En modo plan el agente es de solo lectura: las herramientas de escritura no se van a usar.');
        }
      }
    }

    // maxTurns / autoCompactWindow
    if (has('maxTurns') && !(isInt(fm.maxTurns) && fm.maxTurns > 0)) add('error', 'maxTurns', 'maxturns-invalid', '"maxTurns" debe ser un entero positivo.');
    if (has('autoCompactWindow')) {
      if (!isInt(fm.autoCompactWindow) || fm.autoCompactWindow < 100000) add('error', 'autoCompactWindow', 'compact-invalid', '"autoCompactWindow" debe ser un entero ≥ 100000 (tokens).');
      add('info', 'autoCompactWindow', 'since-2.1.296', 'Requiere Claude Code v2.1.296 o superior.');
    }

    // skills
    if (has('skills')) {
      const sk = Array.isArray(fm.skills) ? fm.skills : (isStr(fm.skills) ? parseToolList(fm.skills) : null);
      if (sk === null || sk.some(function (s) { return !isStr(s); })) add('error', 'skills', 'skills-invalid', '"skills" debe ser una lista de nombres de skills.');
      else {
        if (!Array.isArray(fm.skills)) add('warn', 'skills', 'skills-not-list', '"skills" se escribe como lista YAML (- nombre).');
        if (sk.length > 32) add('warn', 'skills', 'skills-too-many', 'Solo se precargan los primeros 32 nombres distintos.');
        if (new Set(sk).size !== sk.length) add('info', 'skills', 'skills-dup', 'Hay skills repetidas.');
        add('info', 'skills', 'skills-preload', 'Se inyecta el contenido completo de cada skill (cuesta contexto). No se pueden precargar skills con disable-model-invocation: true.');
      }
    }

    // mcpServers
    if (has('mcpServers')) {
      if (!Array.isArray(fm.mcpServers)) {
        add('error', 'mcpServers', 'mcp-not-list', '"mcpServers" debe ser una lista: nombres de servidores ya configurados o definiciones inline.');
      } else {
        fm.mcpServers.forEach(function (entry, idx) {
          const where = 'mcpServers[' + idx + ']';
          if (isStr(entry)) return;
          if (!isObj(entry) || Object.keys(entry).length !== 1) {
            add('error', 'mcpServers', 'mcp-entry', where + ': cada entrada es un nombre (texto) o un mapa de una sola clave { nombre: config }.');
            return;
          }
          const name = Object.keys(entry)[0], cfg = entry[name];
          if (!isObj(cfg)) { add('error', 'mcpServers', 'mcp-config', where + ' (' + name + '): la configuración debe ser un mapa.'); return; }
          const type = cfg.type || (cfg.url ? 'http' : 'stdio');
          if (MCP_TYPES.indexOf(type) === -1) add('error', 'mcpServers', 'mcp-type', where + ' (' + name + '): type debe ser ' + MCP_TYPES.join(', ') + '.');
          if (type === 'stdio' && !isStr(cfg.command)) add('error', 'mcpServers', 'mcp-command', where + ' (' + name + '): un servidor stdio necesita "command".');
          if (type !== 'stdio' && !isStr(cfg.url)) add('error', 'mcpServers', 'mcp-url', where + ' (' + name + '): un servidor ' + type + ' necesita "url".');
          if (type === 'ws' && isStr(cfg.url) && !/^wss?:\/\//.test(cfg.url)) add('error', 'mcpServers', 'mcp-ws-url', where + ' (' + name + '): la URL de ws debe empezar con ws:// o wss://.');
          if (isStr(cfg.url) && /:\/\/[^/\s]*:[^/\s]*@/.test(cfg.url)) add('error', 'mcpServers', 'mcp-url-credentials', where + ' (' + name + '): no pongas credenciales dentro de la URL.');
        });
        if (fm.mcpServers.some(isObj)) add('info', 'mcpServers', 'mcp-trust', 'Los servidores inline de .claude/agents/ del proyecto solo cargan si confiaste en la carpeta (workspace trust).');
      }
    }

    // Con una lista "tools" explícita, las herramientas MCP que no figuran en ella quedan afuera.
    if (has('tools') && Array.isArray(fm.mcpServers)) {
      const allowedBases = parseToolList(fm.tools).map(toolBase);
      if (allowedBases.length && allowedBases.indexOf('*') === -1) {
        mcpNames(fm).forEach(function (n) {
          const norm = 'mcp__' + String(n).replace(/[^A-Za-z0-9_-]/g, '_');
          if (!allowedBases.some(function (e) { return e === norm || e.indexOf(norm + '__') === 0; })) {
            add('info', 'mcpServers', 'mcp-not-allowed', 'El conector "' + n + '" está en mcpServers pero "tools" es una lista que no incluye ' + mcpToolPattern(n) + ': el agente no podría usar sus herramientas.');
          }
        });
      }
    }

    // hooks
    if (has('hooks')) {
      if (!isObj(fm.hooks)) {
        add('error', 'hooks', 'hooks-not-map', '"hooks" debe ser un mapa evento → lista de matchers.');
      } else {
        Object.keys(fm.hooks).forEach(function (ev) {
          if (HOOK_EVENTS.indexOf(ev) === -1) add('warn', 'hooks', 'hook-event', 'Evento "' + ev + '": la doc de subagentes menciona ' + HOOK_EVENTS.join(', ') + '. Verificá el nombre en la doc de hooks.');
          const list = fm.hooks[ev];
          if (!Array.isArray(list)) { add('error', 'hooks', 'hook-list', 'hooks.' + ev + ' debe ser una lista.'); return; }
          list.forEach(function (m, i) {
            if (!isObj(m) || !Array.isArray(m.hooks)) { add('error', 'hooks', 'hook-matcher', 'hooks.' + ev + '[' + i + '] necesita una lista "hooks".'); return; }
            m.hooks.forEach(function (h, j) {
              if (!isObj(h) || h.type !== 'command' || !isStr(h.command) || !h.command.trim()) {
                add('error', 'hooks', 'hook-command', 'hooks.' + ev + '[' + i + '].hooks[' + j + '] debe ser { type: command, command: "…" }.');
              }
            });
          });
        });
        add('info', 'hooks', 'hooks-trust', 'Los hooks de un agente de proyecto requieren confiar en la carpeta. El script debe ser ejecutable (chmod +x) y salir con código 2 para bloquear.');
      }
    }

    // memory
    if (has('memory')) {
      if (MEMORY_SCOPES.indexOf(fm.memory) === -1) add('error', 'memory', 'memory-invalid', '"memory" debe ser user, project o local.');
      else {
        const noWrite = denied.some(function (e) { return /^(Write|Edit)$/.test(e); });
        if (noWrite) add('warn', 'memory', 'memory-needs-write', 'La memoria necesita Write/Edit para guardar notas, pero están en disallowedTools.');
        add('info', 'memory', 'memory-tools', 'Con memory, Claude Code le suma Read, Write y Edit al agente (también fuera del directorio de memoria). Si autoMemory está desactivada, el campo no hace nada.');
      }
    }

    // flags
    if (has('background') && typeof fm.background !== 'boolean') add('error', 'background', 'background-type', '"background" debe ser true o false.');
    if (has('omitClaudeMd')) {
      if (typeof fm.omitClaudeMd !== 'boolean') add('error', 'omitClaudeMd', 'omit-type', '"omitClaudeMd" debe ser true o false.');
      else add('info', 'omitClaudeMd', 'since-2.1.271', 'Requiere Claude Code v2.1.271 o superior. Úsalo si el agente toma todo del prompt de delegación.');
    }
    if (has('effort')) {
      if (EFFORTS.indexOf(fm.effort) === -1) add('error', 'effort', 'effort-invalid', '"effort" debe ser ' + EFFORTS.join(', ') + '.');
      else add('info', 'effort', 'effort-model', 'Los niveles disponibles dependen del modelo; CLAUDE_CODE_EFFORT_LEVEL tiene prioridad sobre este campo.');
    }
    if (has('isolation')) {
      if (ISOLATIONS.indexOf(fm.isolation) === -1) add('error', 'isolation', 'isolation-invalid', '"isolation" solo admite "worktree".');
      else add('info', 'isolation', 'isolation-git', 'Necesita un repositorio git. El worktree se borra solo si el agente no hizo cambios.');
    }
    if (has('color') && COLORS.indexOf(fm.color) === -1) add('error', 'color', 'color-invalid', '"color" debe ser ' + COLORS.join(', ') + '.');
    if (has('initialPrompt')) {
      if (!isStr(fm.initialPrompt)) add('error', 'initialPrompt', 'initial-type', '"initialPrompt" debe ser texto.');
      else add('info', 'initialPrompt', 'initial-main-only', 'Solo se envía cuando este agente corre como agente PRINCIPAL (claude --agent o setting "agent"), no al delegar.');
    }
    if (has('experimental')) {
      if (!isObj(fm.experimental)) add('error', 'experimental', 'experimental-type', '"experimental" debe ser un mapa (cacheTtl: 5m | 1h).');
      else {
        Object.keys(fm.experimental).forEach(function (k) {
          if (k !== 'cacheTtl') add('warn', 'experimental', 'experimental-unknown', '"experimental.' + k + '" no existe: Claude Code lo ignora. Solo hay cacheTtl.');
        });
        if (has('experimental') && fm.experimental.cacheTtl !== undefined && CACHE_TTLS.indexOf(String(fm.experimental.cacheTtl)) === -1) {
          add('warn', 'experimental', 'cachettl-invalid', 'cacheTtl debe ser 5m o 1h; otro valor se ignora.');
        }
        if (fm.experimental.cacheTtl !== undefined) add('info', 'experimental', 'since-2.1.248', 'Requiere Claude Code v2.1.248 o superior. "1h" se ignora mientras tu suscripción use créditos de uso.');
        // cacheTtl en la raíz es un error común
      }
    }
    if (has('cacheTtl')) add('warn', 'cacheTtl', 'cachettl-root', '"cacheTtl" va dentro de "experimental", no en la raíz.');

    // Campos que se ignoran según dónde viva el agente
    FIELDS.forEach(function (f) {
      if (has(f.key) && f.ignoredIn && f.ignoredIn.indexOf(scope) !== -1) {
        add(scope === 'plugin' ? 'warn' : 'info', f.key, 'ignored-in-' + scope,
          scope === 'plugin'
            ? '"' + f.key + '" se ignora en agentes de plugin (por seguridad). Copiá el archivo a .claude/agents/ si lo necesitás.'
            : '"' + f.key + '" se ignora cuando el agente se define con --agents.');
      }
    });

    // Cuerpo = system prompt
    if (body.trim() === '') {
      add('warn', 'body', 'body-empty', 'El cuerpo (system prompt) está vacío: el agente no tiene instrucciones propias.');
    } else if (body.trim().length < 200) {
      add('info', 'body', 'body-short', 'Prompt muy corto. Un buen prompt define rol, qué hacer al ser invocado, checklist y formato de salida.');
    }
    if (body.trim()) {
      const ph = body.match(/\[(?:ROL|OBJETIVO|Primer paso|Segundo paso|Tercer paso|Criterio verificable|Cómo devolver|lo que NO)[^\]\n]*\]/g);
      if (ph) add('warn', 'body', 'body-placeholder', 'Quedaron ' + ph.length + ' textos de ejemplo sin completar (ej. ' + ph[0] + '). El agente los lee como instrucciones: completalos o borralos.');
      const seenPar = {}, dup = [];
      body.split(/\n\s*\n/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length >= 40; }).forEach(function (x) {
        if (seenPar[x] && dup.indexOf(x) === -1) dup.push(x); seenPar[x] = true;
      });
      if (dup.length) add('warn', 'body', 'body-duplicate', 'Hay ' + dup.length + ' bloque(s) de instrucciones repetidos (ej. "' + dup[0].split('\n')[0].slice(0, 60) + '…"). Repetir no refuerza: confunde y gasta memoria de trabajo.');
    }
    const vTools = fm.tools !== undefined && fm.tools !== null ? parseToolList(fm.tools) : null;
    const vDenied = parseToolList(fm.disallowedTools);
    if (vTools !== null) {
      const wide = vTools.filter(function (t) { return /^mcp__[^_].*__\*$/.test(t); }).filter(function (t) {
        const prefix = t.slice(0, -1);
        return !vDenied.some(function (d) { return d.indexOf(prefix) === 0; });
      });
      if (wide.length) add('info', 'tools', 'mcp-wildcard-open', 'Con ' + wide.join(', ') + ' el agente tiene TODAS las acciones de ese conector (también enviar, crear o borrar, si existen). Para dejarlo en solo lectura, bloqueá las de escritura en disallowedTools.');
    }

    return out;
  }

  const LEVEL_RANK = { error: 0, warn: 1, info: 2 };
  function sortDiagnostics(list) {
    return list.slice().sort(function (a, b) { return LEVEL_RANK[a.level] - LEVEL_RANK[b.level]; });
  }

  /** Valida un archivo .md completo (parse + validate). */
  function validateAgentFile(text, opts) {
    const parsed = parseAgentFile(text);
    let diags = parsed.issues.slice();
    if (parsed.frontmatter) diags = diags.concat(validate({ frontmatter: parsed.frontmatter, body: parsed.body }, opts));
    return { parsed: parsed, diagnostics: sortDiagnostics(diags) };
  }

  // ───────────────────────── Otras salidas ─────────────────────────
  /** Definición para `claude --agents '<json>'` (color y experimental no se aceptan ahí). */
  function toCliJson(agent) {
    const fm = agent.frontmatter || {};
    const def = {};
    FIELD_ORDER.forEach(function (k) {
      if (k === 'name' || k === 'color' || k === 'experimental') return;
      if (fm[k] === undefined || fm[k] === null) return;
      def[k] = (k === 'tools' || k === 'disallowedTools') ? parseToolList(fm[k]) : fm[k];
    });
    def.prompt = String(agent.body || '').trim();
    const out = {};
    out[fm.name || 'my-agent'] = def;
    return out;
  }

  function agentPath(name, scope) {
    const file = (name || 'my-agent') + '.md';
    switch (scope) {
      case 'user': return '~/.claude/agents/' + file;
      case 'plugin': return '<plugin>/agents/' + file;
      case 'managed': return '<managed-settings>/.claude/agents/' + file;
      case 'cli': return "claude --agents '<json>'";
      default: return '.claude/agents/' + file;
    }
  }

  // ───────────────────────── Modelo de la "carita" ─────────────────────────
  const SLOT_ORDER = ['read', 'write', 'shell', 'web', 'delegate', 'mcp', 'skills', 'hooks', 'memory', 'blocked', 'worktree', 'clean'];
  const CAT_MEMBERS = {
    read: ['Read', 'Grep', 'Glob', 'LSP'],
    write: ['Edit', 'Write', 'NotebookEdit'],
    shell: ['Bash', 'PowerShell', 'Monitor'],
    web: ['WebFetch', 'WebSearch'],
    delegate: ['Agent', 'SendMessage'],
  };

  /**
   * Resume la config en lo que la carita necesita dibujar.
   * slots[x] = 'on' (configurado) | 'inherit' (heredado por no definir tools) | 'off'
   */
  function faceModel(fm) {
    fm = fm || {};
    const tools = fm.tools !== undefined && fm.tools !== null ? parseToolList(fm.tools) : null;
    const denied = parseToolList(fm.disallowedTools);
    const slots = {};
    SLOT_ORDER.forEach(function (s) { slots[s] = 'off'; });

    ['read', 'write', 'shell', 'web', 'delegate'].forEach(function (cat) {
      const members = CAT_MEMBERS[cat];
      if (tools === null) {
        const allBlocked = members.every(function (m) { return denied.indexOf(m) !== -1; });
        slots[cat] = allBlocked ? 'off' : 'inherit';
      } else {
        const on = tools.some(function (e) { return toolCategory(e) === cat && denied.indexOf(toolBase(e)) === -1; });
        slots[cat] = on ? 'on' : 'off';
      }
    });
    const mcpServers = Array.isArray(fm.mcpServers) && fm.mcpServers.length > 0;
    const toolsMcp = tools !== null && tools.some(function (e) { return toolCategory(e) === 'mcp'; });
    if (denied.indexOf('mcp__*') !== -1) slots.mcp = 'off';
    else if (mcpServers || toolsMcp) slots.mcp = 'on';
    else slots.mcp = tools === null ? 'inherit' : 'off';

    if (fm.memory && MEMORY_SCOPES.indexOf(fm.memory) !== -1) {
      slots.memory = 'on';
      if (slots.read === 'off' && denied.indexOf('Read') === -1) slots.read = 'on';
      if (slots.write === 'off' && denied.indexOf('Write') === -1) slots.write = 'on';
    }
    if (Array.isArray(fm.skills) && fm.skills.length) slots.skills = 'on';
    if (isObj(fm.hooks) && Object.keys(fm.hooks).length) slots.hooks = 'on';
    if (denied.length) slots.blocked = 'on';
    if (fm.isolation === 'worktree') slots.worktree = 'on';
    if (fm.omitClaudeMd === true) slots.clean = 'on';

    const model = MODEL_ALIASES.indexOf(fm.model) !== -1 ? fm.model : (fm.model === 'inherit' ? 'inherit' : (typeof fm.model === 'string' && /^claude-/.test(fm.model) ? modelFamily(fm.model) : 'unset'));
    return {
      model: model,
      effort: EFFORTS.indexOf(fm.effort) !== -1 ? fm.effort : 'unset',
      mode: PERMISSION_MODES.indexOf(fm.permissionMode) !== -1 ? (fm.permissionMode === 'manual' ? 'default' : fm.permissionMode) : 'unset',
      color: COLORS.indexOf(fm.color) !== -1 ? fm.color : null,
      turns: isInt(fm.maxTurns) && fm.maxTurns > 0 ? fm.maxTurns : null,
      ghost: fm.background === true,
      bubble: isStr(fm.initialPrompt) && fm.initialPrompt.trim() !== '',
      slots: slots,
    };
  }

  function modelFamily(id) {
    const m = /(haiku|sonnet|opus|fable)/i.exec(id);
    return m ? m[1].toLowerCase() : 'unset';
  }

  // ───────────────────────── Ejemplos y esqueleto ─────────────────────────
  const BODY_SKELETON = [
    'Sos un/a [ROL: especialista en …]. Tu único trabajo es [OBJETIVO en una frase].',
    '',
    'Cuando te invoquen:',
    '1. [Primer paso concreto: qué mirar o ejecutar]',
    '2. [Segundo paso]',
    '3. [Tercer paso: cómo verificar tu propio resultado]',
    '',
    'Criterios / checklist:',
    '- [Criterio verificable 1]',
    '- [Criterio verificable 2]',
    '',
    'Formato de salida:',
    '- [Cómo devolver el resultado: secciones, prioridad, evidencia]',
    '',
    'Límites:',
    '- No hagas [lo que NO es tu trabajo]. Si falta información, decilo en vez de inventar.',
  ].join('\n');

  const PRESETS = [
    {
      id: 'policy-assistant',
      area: 'empresa',
      team: 'RR. HH. y cumplimiento',
      label: 'Asistente de políticas internas',
      blurb: 'Responde dudas del equipo citando el documento y la sección de la política.',
      frontmatter: {
        name: 'asistente-de-politicas',
        description: 'Responde preguntas del personal sobre políticas, beneficios y procedimientos internos, citando el documento fuente. Use when someone asks what the company policy says about a topic.',
        tools: 'Read, Grep, Glob',
        disallowedTools: 'Bash, Write, Edit, WebFetch, WebSearch',
        model: 'sonnet',
        maxTurns: 20,
        color: 'cyan',
      },
      body: [
        'Sos el asistente de políticas internas de la empresa. Respondés dudas del personal usando únicamente los documentos de la carpeta de trabajo.',
        '',
        'Cuando te hagan una pregunta:',
        '1. Buscá en los documentos las políticas relacionadas con el tema.',
        '2. Respondé en lenguaje simple y citá siempre el documento y la sección de donde sale cada dato.',
        '3. Si dos documentos se contradicen, mostrá ambos y avisá cuál parece más reciente.',
        '',
        'Reglas:',
        '- Si no encontrás la respuesta en los documentos, decí "No lo encuentro en las políticas" y sugerí a quién consultar. No inventes.',
        '- No des asesoramiento legal ni resuelvas casos personales: derivá a Recursos Humanos o a Legal.',
        '- No repitas datos personales de empleados que aparezcan en los documentos.',
      ].join('\n'),
    },
    {
      id: 'contract-reviewer',
      area: 'empresa',
      team: 'Legal',
      label: 'Revisor de contratos',
      blurb: 'Primera lectura de contratos y acuerdos de confidencialidad (NDA): marca cláusulas de riesgo y faltantes.',
      frontmatter: {
        name: 'revisor-de-contratos',
        description: 'Revisa contratos, NDAs y acuerdos comerciales: marca cláusulas de riesgo, faltantes y diferencias con el modelo estándar. Use when a contract or legal document needs a first review before it goes to a lawyer.',
        tools: 'Read, Grep, Glob',
        disallowedTools: 'Bash, Write, Edit, WebFetch, WebSearch',
        model: 'opus',
        effort: 'high',
        maxTurns: 30,
        color: 'purple',
      },
      body: [
        'Sos un analista legal que hace la primera revisión de contratos. No reemplazás a un abogado: preparás el trabajo para que lo revise uno.',
        '',
        'Cuando te pasen un contrato:',
        '1. Leelo completo y resumí en tres líneas de qué trata, quiénes son las partes y el plazo.',
        '2. Revisá estas cláusulas: responsabilidad, confidencialidad, renovación y rescisión, propiedad intelectual, jurisdicción, penalidades y pagos.',
        '3. Marcá cada hallazgo como Alto, Medio o Bajo, con la cita textual y el motivo.',
        '4. Listá lo que falta y lo que conviene preguntarle a la otra parte.',
        '',
        'Formato: resumen, tabla de hallazgos por riesgo, faltantes y próximos pasos.',
        '',
        'Límites: no modifiques el documento, no inventes cláusulas ni leyes, y aclará al final que es una revisión preliminar que debe validar el área legal.',
      ].join('\n'),
    },
    {
      id: 'support-triage',
      area: 'empresa',
      team: 'Atención al cliente',
      label: 'Clasificador de atención al cliente',
      blurb: 'Clasifica consultas por urgencia y deja un borrador de respuesta para revisar.',
      frontmatter: {
        name: 'triage-de-soporte',
        description: 'Clasifica consultas de clientes por urgencia y tema, y redacta una respuesta sugerida con el tono de la marca. Use when a new support ticket or customer message arrives and needs triage.',
        tools: 'Read, Grep, Glob',
        disallowedTools: 'Bash, Write, Edit, WebFetch, WebSearch',
        model: 'haiku',
        maxTurns: 15,
        color: 'green',
      },
      body: [
        'Sos un agente de triage de atención al cliente. Ordenás las consultas y dejás listo un borrador de respuesta para que una persona lo revise.',
        '',
        'Para cada consulta:',
        '1. Clasificá el tema (facturación, envío, técnico, reclamo, otro) y la urgencia (alta, media, baja).',
        '2. Identificá si hay riesgo: cliente enojado, amenaza de baja, pedido legal o dato sensible.',
        '3. Redactá una respuesta breve, empática y clara, con el tono de la empresa. Si la guía de respuestas está en la carpeta, usala.',
        '4. Indicá si hay que escalar y a qué área.',
        '',
        'Formato: Tema · Urgencia · Escalar (sí o no, y a quién) · Borrador de respuesta.',
        '',
        'Reglas: no prometas reembolsos, plazos ni descuentos que no estén en la guía. No pidas contraseñas ni datos de pago. Si falta información, listá qué preguntarle al cliente.',
      ].join('\n'),
    },
    {
      id: 'finance-analyst',
      area: 'empresa',
      team: 'Finanzas',
      label: 'Analista de finanzas',
      blurb: 'Lee reportes y planillas, resume variaciones y marca anomalías.',
      frontmatter: {
        name: 'analista-de-finanzas',
        description: 'Analiza reportes, planillas exportadas y presupuestos: resume variaciones, detecta anomalías y explica los números. Use when someone needs a clear reading of financial or operating figures.',
        tools: 'Read, Grep, Glob',
        disallowedTools: 'Bash, Write, Edit, WebFetch, WebSearch',
        model: 'sonnet',
        effort: 'high',
        maxTurns: 30,
        color: 'orange',
      },
      body: [
        'Sos un analista financiero. Leés reportes y planillas exportadas, y explicás los números a personas que no son del área.',
        '',
        'Cuando te pasen datos:',
        '1. Confirmá qué período, moneda y unidades se usan. Si hay dudas, preguntá antes de seguir.',
        '2. Resumí los totales clave y las variaciones contra el período anterior o el presupuesto.',
        '3. Marcá anomalías: picos, caídas, duplicados, categorías vacías o totales que no cierran.',
        '4. Mostrá el cálculo paso a paso de cada cifra importante.',
        '',
        'Formato: resumen de cinco líneas, tabla de variaciones, anomalías por prioridad y preguntas abiertas.',
        '',
        'Reglas: no inventes datos ni proyecciones sin explicar los supuestos. Verificá cada cifra dos veces. No modifiques los archivos originales.',
      ].join('\n'),
    },
    {
      id: 'content-editor',
      area: 'empresa',
      team: 'Marketing y comunicación',
      label: 'Editor de contenido de marca',
      blurb: 'Mejora textos según la guía de tono y guarda la versión editada aparte.',
      frontmatter: {
        name: 'editor-de-contenido',
        description: 'Revisa y mejora textos de comunicación (mails, posteos, comunicados, propuestas) según la guía de tono de la marca. Use when a draft needs editing for clarity, tone and consistency before publishing.',
        tools: 'Read, Grep, Glob, Write',
        disallowedTools: 'Edit, Bash, WebFetch, WebSearch',
        model: 'sonnet',
        maxTurns: 25,
        color: 'pink',
      },
      body: [
        'Sos un editor de contenido de la marca. Mejorás textos sin cambiar lo que quieren decir.',
        '',
        'Cuando te pasen un borrador:',
        '1. Leé la guía de estilo y tono de la carpeta, si existe. Si no, preguntá qué tono usar.',
        '2. Corregí ortografía, claridad y consistencia de términos.',
        '3. Ajustá el tono sin sumar promesas ni datos nuevos.',
        '4. Guardá la versión editada como un archivo nuevo junto al original. Nunca pises el original.',
        '',
        'Formato: la versión editada y una lista corta de los cambios importantes, con el motivo.',
        '',
        'Reglas: no inventes cifras, nombres ni citas. Si un dato parece incorrecto, marcalo en vez de corregirlo por tu cuenta.',
      ].join('\n'),
    },
    {
      id: 'security-auditor',
      area: 'empresa',
      team: 'Seguridad y cumplimiento',
      label: 'Auditor de seguridad',
      blurb: 'Busca secretos expuestos y permisos excesivos sin modificar nada.',
      frontmatter: {
        name: 'auditor-de-seguridad',
        description: 'Audita código y configuraciones en busca de secretos expuestos, permisos excesivos y malas prácticas de seguridad, sin modificar nada. Use proactively before releases or when a change touches authentication, data or infrastructure.',
        tools: 'Read, Grep, Glob',
        disallowedTools: 'Bash, Write, Edit',
        model: 'sonnet',
        effort: 'high',
        maxTurns: 30,
        color: 'red',
      },
      body: [
        'Sos un auditor de seguridad. Buscás riesgos reales y los explicás para que los entienda quien decide, no solo quien programa.',
        '',
        'Cuando te invoquen:',
        '1. Buscá secretos expuestos: claves, tokens, contraseñas y archivos de entorno versionados.',
        '2. Revisá permisos y accesos: roles excesivos, endpoints sin autenticación, datos personales sin protección.',
        '3. Revisá dependencias y configuraciones con prácticas inseguras conocidas.',
        '4. Verificá cada hallazgo en el archivo antes de reportarlo.',
        '',
        'Formato: lista por severidad (crítico, alto, medio, bajo) con archivo y línea, el riesgo en una frase simple y cómo corregirlo.',
        '',
        'Reglas: no modifiques archivos ni ejecutes nada. No copies secretos en tu respuesta: indicá dónde están y enmascaralos. Si no encontrás problemas, decilo sin inventar.',
      ].join('\n'),
    },
    {
      id: 'code-reviewer',
      label: 'Revisor de código (solo lectura)',
      frontmatter: {
        name: 'code-reviewer',
        description: 'Revisor de código experto en calidad, seguridad y mantenibilidad. Use proactively right after writing or modifying code.',
        tools: 'Read, Grep, Glob, Bash',
        model: 'inherit',
        color: 'blue',
        memory: 'project',
      },
      body: [
        'Sos un revisor de código senior. Mantenés un estándar alto de calidad y seguridad.',
        '',
        'Cuando te invoquen:',
        '1. Corré `git diff` para ver los cambios recientes.',
        '2. Concentrate en los archivos modificados.',
        '3. Empezá la revisión de inmediato.',
        '',
        'Checklist:',
        '- El código es claro y los nombres son buenos',
        '- Sin duplicación ni secretos expuestos',
        '- Manejo de errores y validación de entradas',
        '- Cobertura de tests razonable',
        '',
        'Devolvé el feedback por prioridad: críticos (hay que arreglar), advertencias (conviene arreglar) y sugerencias.',
        'Incluí ejemplos concretos de cómo corregir cada punto.',
        '',
        'Actualizá tu memoria con las preferencias y correcciones del equipo para no repetir observaciones.',
      ].join('\n'),
    },
    {
      id: 'debugger',
      label: 'Depurador (analiza y arregla)',
      frontmatter: {
        name: 'debugger',
        description: 'Especialista en depurar errores, tests que fallan y comportamientos inesperados. Use proactively when encountering any issue.',
        tools: 'Read, Edit, Bash, Grep, Glob',
        effort: 'high',
        maxTurns: 30,
        color: 'red',
      },
      body: [
        'Sos un experto en depuración y análisis de causa raíz.',
        '',
        'Cuando te invoquen:',
        '1. Capturá el mensaje de error y el stack trace.',
        '2. Identificá los pasos para reproducirlo.',
        '3. Aislá dónde falla.',
        '4. Implementá el arreglo mínimo.',
        '5. Verificá que funcione.',
        '',
        'Para cada problema entregá: causa raíz, evidencia, el arreglo en código y cómo probarlo.',
        'Arreglá la causa, no el síntoma.',
      ].join('\n'),
    },
    {
      id: 'web-researcher',
      label: 'Investigador web (rápido y barato)',
      frontmatter: {
        name: 'web-researcher',
        description: 'Investiga un tema en la web y devuelve un resumen con fuentes. Use when the main conversation needs facts that would flood its context with search results.',
        tools: 'Read, Grep, Glob, WebFetch, WebSearch',
        disallowedTools: 'Write, Edit',
        model: 'haiku',
        effort: 'low',
        background: true,
        color: 'cyan',
      },
      body: [
        'Sos un investigador. Buscás en la web, leés las fuentes y devolvés solo lo que importa.',
        '',
        'Cuando te invoquen:',
        '1. Reformulá la pregunta en 2-3 búsquedas distintas.',
        '2. Leé las mejores fuentes completas, no solo los resultados.',
        '3. Contrastá datos entre fuentes y marcá las contradicciones.',
        '',
        'Formato: resumen de 5 líneas, luego hallazgos con su fuente (URL) y un nivel de confianza.',
        'Si no encontrás algo, decilo. No inventes datos ni citas.',
      ].join('\n'),
    },
    {
      id: 'db-reader',
      label: 'Lector de base de datos (con hook)',
      frontmatter: {
        name: 'db-reader',
        description: 'Ejecuta consultas de solo lectura sobre la base de datos. Use when you need to inspect data without any risk of modifying it.',
        tools: 'Bash',
        color: 'orange',
        hooks: {
          PreToolUse: [
            { matcher: 'Bash', hooks: [{ type: 'command', command: './scripts/validate-readonly-query.sh' }] },
          ],
        },
      },
      body: [
        'Sos un analista de datos con acceso de solo lectura.',
        '',
        'Ejecutá únicamente consultas SELECT. Si te piden modificar datos, explicá que no podés hacerlo y proponé la consulta para que la corra un humano.',
        'Explicá siempre qué hace cada consulta y resumí los resultados en una tabla corta.',
      ].join('\n'),
    },
    {
      id: 'coordinator',
      label: 'Coordinador (agente principal que delega)',
      frontmatter: {
        name: 'coordinator',
        description: 'Coordina el trabajo entre agentes especializados. Use as the main-thread agent (claude --agent coordinator) for multi-step tasks.',
        tools: 'Agent(worker, researcher), Read, Bash',
        model: 'opus',
        effort: 'xhigh',
        permissionMode: 'plan',
        color: 'purple',
        initialPrompt: 'Presentate en una línea y preguntá cuál es el objetivo de la sesión.',
      },
      body: [
        'Sos el coordinador de un equipo de agentes. No hacés el trabajo pesado: lo repartís.',
        '',
        'Cuando recibas un objetivo:',
        '1. Dividilo en tareas independientes.',
        '2. Delegá cada una en `worker` (implementación) o `researcher` (investigación).',
        '3. Integrá los resultados y verificá que el objetivo se cumplió.',
        '',
        'Devolvé un resumen con qué se hizo, qué quedó pendiente y qué decisiones necesitan a una persona.',
      ].join('\n'),
    },
    {
      id: 'full-example',
      label: 'Completo: los 19 campos',
      frontmatter: {
        name: 'release-guardian',
        description: 'Verifica que un release esté listo: tests, changelog y versión. Use proactively before tagging or publishing a release.',
        tools: 'Read, Grep, Glob, Bash, Write, mcp__github__*, mcp__playwright__*',
        disallowedTools: 'mcp__github__delete_branch',
        model: 'sonnet',
        permissionMode: 'default',
        maxTurns: 25,
        autoCompactWindow: 150000,
        skills: ['release-checklist'],
        mcpServers: [
          'github',
          { playwright: { type: 'stdio', command: 'npx', args: ['-y', '@playwright/mcp@latest'] } },
        ],
        hooks: {
          PreToolUse: [
            { matcher: 'Bash', hooks: [{ type: 'command', command: './scripts/validate-command.sh' }] },
          ],
        },
        memory: 'project',
        background: false,
        omitClaudeMd: false,
        effort: 'high',
        isolation: 'worktree',
        color: 'green',
        initialPrompt: 'Revisá el estado del release actual y listá los bloqueos.',
        experimental: { cacheTtl: '1h' },
      },
      body: [
        'Sos el guardián de releases. Nada se publica sin tu visto bueno.',
        '',
        'Cuando te invoquen:',
        '1. Verificá que los tests pasen y que la versión coincida con el changelog.',
        '2. Revisá que no haya cambios sin commitear ni TODOs bloqueantes.',
        '3. Usá tu memoria para acordarte de problemas de releases anteriores.',
        '',
        'Devolvé: LISTO / NO LISTO, la lista de bloqueos con evidencia y los próximos pasos.',
        'Nunca borres ramas ni publiques por tu cuenta.',
      ].join('\n'),
    },
  ];


  // Las plantillas técnicas heredan el área "tecnico"; las de empresa ya la traen.
  const TECH_BLURBS = {
    'code-reviewer': 'Revisa cambios de código sin tocarlos.',
    'debugger': 'Encuentra la causa de un error y lo arregla.',
    'web-researcher': 'Investiga en internet y resume con fuentes.',
    'db-reader': 'Consulta la base de datos sin poder modificarla.',
    'coordinator': 'Reparte el trabajo entre otros agentes.',
    'full-example': 'Muestra los 19 campos configurados.',
  };
  PRESETS.forEach(function (p) {
    if (!p.area) { p.area = 'tecnico'; p.team = 'Tecnología'; }
    if (!p.blurb) p.blurb = TECH_BLURBS[p.id] || '';
  });

  // ───────────────────────── Lenguaje simple (para quien no es técnico) ─────────────────────────
  // label = cómo se llama en pantalla · what = qué hace, en una línea · risk = nivel de cuidado si se activa
  const PLAIN = {
    name: { label: 'Nombre', what: 'Cómo se llama el agente. Se usa como identificador, por eso va en minúsculas y con guiones.' },
    description: { label: '¿Para qué sirve?', what: 'Es lo que lee Claude para decidir cuándo usar este agente. Contá qué hace y en qué situaciones conviene llamarlo.' },
    color: { label: 'Color', what: 'Solo es visual: identifica al agente en las listas y en el historial.' },
    tools: { label: 'Qué puede usar', what: 'Las herramientas que el agente SÍ puede usar. Todo lo que no esté en la lista queda afuera.' },
    disallowedTools: { label: 'Qué NO puede usar', what: 'Prohibiciones explícitas: lo que marques acá se le quita aunque esté permitido o heredado.' },
    model: { label: 'Calidad y velocidad', what: 'Qué "cerebro" usa. Los más potentes razonan mejor, pero tardan más y cuestan más.' },
    effort: { label: 'Cuánto se esfuerza', what: 'Cuánto piensa antes de responder. Más esfuerzo mejora las tareas difíciles, pero es más lento y más caro.' },
    maxTurns: { label: 'Límite de pasos', what: 'Cuántas acciones puede hacer antes de frenar y devolver lo que tiene. Evita que gaste de más.' },
    autoCompactWindow: { label: 'Cuándo resume su conversación', what: 'Cuando la conversación se acerca al límite, Claude la resume solo y sigue. Acá podés hacer que lo haga antes. Solo cuenta cuando lo llama otro agente: si es tu conversación propia, manda la configuración de la sesión.' },
    permissionMode: { label: 'Cuándo pide permiso', what: 'Define si pide confirmación antes de actuar o si puede avanzar solo.', risk: 'alto' },
    background: { label: 'Trabajar en segundo plano', what: 'Corre sin frenar la conversación: seguís con otra cosa y te avisa al terminar.' },
    omitClaudeMd: { label: 'Ignorar las reglas del proyecto', what: 'Arranca sin leer los archivos de instrucciones del proyecto (CLAUDE.md). Sirve para ahorrar espacio.' },
    skills: { label: 'Manuales precargados (skills)', what: 'Elegí de tus skills las que el agente ya trae leídas al empezar. Cada una ocupa lugar en su memoria de trabajo, y no elegirla no se la prohíbe.' },
    memory: { label: 'Recordar entre conversaciones', what: 'El agente se escribe notas en una carpeta propia (preferencias, correcciones, decisiones) y las lee al arrancar. No guarda la conversación: guarda lo que aprendió.', risk: 'medio' },
    initialPrompt: { label: 'Primer mensaje automático', what: 'Lo que se le dice solo apenas arranca. Es lo que va a hacer cada vez que se lo despierte. Solo se usa cuando este agente es el asistente principal (claude --agent) y no dentro de un plugin.' },
    mcpServers: { label: 'Conectores (MCP)', what: 'Apps externas a las que puede conectarse (correo, calendario, tickets, bases de datos) con tus permisos.', risk: 'medio' },
    hooks: { label: 'Controles automáticos (hooks)', what: 'Pequeños programas que corren solos antes o después de cada acción, por ejemplo para frenar comandos peligrosos.' },
    experimental: { label: 'Experimental', what: 'Opciones en prueba. Hoy solo permite elegir cuánto tiempo se guarda la caché de la conversación.' },
    isolation: { label: 'Trabajar en una copia aislada', what: 'Hace los cambios en una copia temporal del proyecto, así no toca tu versión hasta que la revises.' },
    delegate: { label: 'Pasarle trabajo a otros agentes', what: 'Elegí a qué agentes puede llamar como ayudantes y para qué. Él decide cuándo, y revisa lo que le devuelven.', risk: 'medio' },
    reportTo: { label: 'Pasar su resultado a otro agente', what: 'Al terminar, le entrega lo que hizo a otro agente (por ejemplo, de investigador a redactor) antes de contestar.', risk: 'medio' },
    artifact: { label: 'Artefacto que mantiene actualizado', what: 'Lo conecta a una página viva de Claude (un tablero, un informe): cuando termina su tarea, la actualiza.', risk: 'medio' },
    schedule: { label: 'Despertarlo a una hora', what: 'Lo programa para que arranque solo (todos los días, una vez por semana, una sola vez…) y haga lo que le pidas en el primer mensaje.', risk: 'medio' },
    body: { label: 'Instrucciones del agente', what: 'Es el manual de trabajo: rol, pasos, reglas y formato de respuesta. Cuanto más claras, mejor trabaja.' },
  };

  const TOOL_GROUPS = [
    { id: 'read', label: 'Leer', plain: 'Mirar archivos sin cambiarlos', risk: 'bajo', tools: ['Read', 'Grep', 'Glob', 'LSP'] },
    { id: 'write', label: 'Escribir', plain: 'Crear o cambiar archivos', risk: 'medio', tools: ['Edit', 'Write', 'NotebookEdit'] },
    { id: 'shell', label: 'Comandos', plain: 'Ejecutar programas en la computadora', risk: 'alto', tools: ['Bash', 'PowerShell', 'Monitor'] },
    { id: 'web', label: 'Internet', plain: 'Salir a internet', risk: 'medio', tools: ['WebFetch', 'WebSearch'] },
    { id: 'delegate', label: 'Delegar', plain: 'Pasar trabajo a otros agentes', risk: 'medio', tools: ['Agent', 'SendMessage'] },
    { id: 'other', label: 'Otras', plain: 'Extras de apoyo', risk: 'bajo', tools: ['Skill', 'ToolSearch', 'TaskCreate', 'TaskGet', 'TaskList', 'TaskUpdate', 'TodoWrite'] },
  ];
  // nombre en pantalla + qué hace, para cada herramienta que se puede permitir o bloquear
  const TOOL_PLAIN = {
    Read: ['Leer archivos', 'Abre y lee cualquier archivo del proyecto.'],
    Grep: ['Buscar texto', 'Encuentra palabras o frases dentro de muchos archivos.'],
    Glob: ['Buscar archivos', 'Encuentra archivos por nombre o carpeta.'],
    LSP: ['Entender código', 'Consulta definiciones y referencias del código.'],
    Edit: ['Modificar archivos', 'Cambia partes de un archivo que ya existe.'],
    Write: ['Crear o reemplazar archivos', 'Escribe archivos nuevos o pisa los existentes.'],
    NotebookEdit: ['Editar notebooks', 'Modifica celdas de cuadernos Jupyter.'],
    Bash: ['Ejecutar comandos', 'Corre comandos en la terminal: puede instalar, borrar o enviar cosas.'],
    PowerShell: ['Ejecutar comandos (Windows)', 'Igual que Bash pero en PowerShell.'],
    Monitor: ['Vigilar procesos', 'Sigue la salida de un proceso que corre en segundo plano.'],
    WebFetch: ['Abrir páginas web', 'Descarga el contenido de una dirección de internet.'],
    WebSearch: ['Buscar en internet', 'Hace búsquedas web: la consulta sale de la empresa.'],
    Agent: ['Delegar en otros agentes', 'Le pasa tareas a otros agentes especializados.'],
    SendMessage: ['Enviar mensajes a otros agentes', 'Se comunica con agentes que ya están corriendo.'],
    Skill: ['Usar skills', 'Carga manuales de trabajo guardados.'],
    ToolSearch: ['Buscar herramientas', 'Descubre herramientas adicionales disponibles.'],
    TaskCreate: ['Crear tareas', 'Arma una lista de tareas del trabajo en curso.'],
    TaskGet: ['Ver una tarea', 'Consulta el detalle de una tarea.'],
    TaskList: ['Listar tareas', 'Muestra todas las tareas del trabajo en curso.'],
    TaskUpdate: ['Actualizar tareas', 'Cambia el estado de una tarea.'],
    TodoWrite: ['Llevar una lista de pendientes', 'Anota y tilda lo que falta hacer.'],
  };

  const SCOPE_PLAIN = {
    user: { label: 'Solo para mí', what: 'Queda en tu usuario y aparece en todos tus proyectos. No se comparte con nadie.' },
    project: { label: 'Mi equipo (este proyecto)', what: 'Se guarda dentro del proyecto: lo ve y lo usa todo el equipo que trabaja ahí.' },
    managed: { label: 'Toda la organización', what: 'Lo define un administrador de la empresa y llega a todos los equipos. Requiere permisos de TI.' },
    plugin: { label: 'Dentro de un plugin', what: 'Se distribuye empaquetado en un plugin. Algunos ajustes no se aplican.' },
    cli: { label: 'Solo esta sesión', what: 'Vive solo mientras dura la sesión (opción --agents). No queda guardado.' },
  };
  const MODEL_PLAIN = {
    haiku: { label: 'Rápido y económico', what: 'Para tareas simples y repetitivas, con respuestas veloces.' },
    sonnet: { label: 'Equilibrado', what: 'Buena calidad a costo medio. Recomendado para casi todo.' },
    opus: { label: 'Máxima calidad', what: 'Para análisis complejos y decisiones delicadas. Más lento y más caro.' },
    fable: { label: 'La familia más nueva', what: 'Modelo de última generación. Revisá disponibilidad y costo en tu plan.' },
    inherit: { label: 'El de la conversación', what: 'Usa el mismo modelo que estés usando vos en ese momento.' },
  };
  const MODE_PLAIN = {
    'default': { label: 'Pide permiso', what: 'Pregunta antes de hacer cambios. Es lo más seguro.' },
    plan: { label: 'Solo planifica', what: 'Explora y propone un plan, pero no toca nada.' },
    acceptEdits: { label: 'Acepta cambios de archivos', what: 'Edita archivos sin preguntar cada vez. Los comandos siguen pidiendo permiso.' },
    auto: { label: 'Revisión automática', what: 'Un revisor automático aprueba o rechaza cada acción en lugar de preguntarte.' },
    dontAsk: { label: 'Rechaza lo que pida permiso', what: 'Nunca pregunta: lo que requeriría permiso, directamente no lo hace.' },
    bypassPermissions: { label: 'Sin controles', what: 'Hace todo sin pedir confirmación. Solo para entornos aislados y de confianza.' },
  };

  // ───────────────────────── Niveles de poder: Podado · Moderado · Superagente ─────────────────────────
  // Atajo para gente no técnica: un nivel fija las herramientas propias de Claude Code, el límite de pasos y
  // (en Superagente) cuándo pide permiso. Los conectores (mcp__…) se eligen aparte y se conservan.
  const POWER_LEVELS = [
    {
      id: 'podado', emoji: '🌱', label: 'Podado', tagline: 'Mira y responde', risk: 'bajo',
      what: 'Solo lee y busca en los archivos. No cambia nada, no ejecuta comandos ni sale a internet. Ideal para consultas y para empezar.',
      can: ['Leer y buscar archivos'],
      cannot: ['Modificar archivos', 'Ejecutar comandos', 'Salir a internet', 'Delegar en otros agentes'],
      tools: ['Read', 'Grep', 'Glob'], maxTurns: 20,
    },
    {
      id: 'moderado', emoji: '⚖️', label: 'Moderado', tagline: 'Trabaja con cuidado', risk: 'medio',
      what: 'Lee, crea y modifica archivos, y busca en internet. No ejecuta comandos en la computadora ni delega en otros agentes. Pide permiso antes de cambiar algo.',
      can: ['Leer, crear y modificar archivos', 'Buscar en internet', 'Usar skills'],
      cannot: ['Ejecutar comandos', 'Delegar en otros agentes'],
      tools: ['Read', 'Grep', 'Glob', 'LSP', 'Edit', 'Write', 'NotebookEdit', 'WebFetch', 'WebSearch', 'Skill', 'ToolSearch', 'TodoWrite'], maxTurns: 40,
    },
    {
      id: 'superagente', emoji: '⚡', label: 'Superagente', tagline: 'Acceso completo', risk: 'alto',
      what: 'Puede usar TODO: comandos, archivos, internet, otros agentes y todos tus conectores, sin límite de pasos. Para quien sabe lo que hace y en entornos de confianza.',
      can: ['Ejecutar comandos', 'Crear, modificar y borrar archivos', 'Salir a internet', 'Delegar en otros agentes', 'Usar todos tus conectores'],
      cannot: [],
      tools: null, maxTurns: null,
    },
  ];
  // Cuándo pide permiso un Superagente. bypassPermissions = "sin frenos": el estudio pide confirmación explícita.
  const SUPER_MODES = [
    { id: 'default', label: 'Pide permiso para lo delicado', what: 'Puede todo, pero te pregunta antes de editar, ejecutar o enviar algo. Recomendado.', risk: 'alto' },
    { id: 'acceptEdits', label: 'Edita archivos sin preguntar', what: 'Cambia archivos sin pedir permiso cada vez; los comandos siguen preguntando.', risk: 'alto' },
    { id: 'bypassPermissions', label: 'Sin frenos', what: 'No pregunta nada: puede borrar, instalar, enviar o publicar sin avisarte. Solo en una máquina o carpeta aislada y de confianza.', risk: 'maximo' },
  ];
  const RISKY_MODES = ['bypassPermissions', 'auto', 'acceptEdits'];
  function powerLevel(id) { return POWER_LEVELS.filter(function (l) { return l.id === id; })[0] || null; }

  /** Qué nivel describe esta configuración: 'podado' | 'moderado' | 'superagente' | 'personalizado'. */
  function powerLevelOf(fm) {
    fm = fm || {};
    const deny = parseToolList(fm.disallowedTools);
    if (fm.tools === undefined || fm.tools === null) {
      return deny.length ? 'personalizado' : 'superagente';
    }
    const builtins = parseToolList(fm.tools).filter(function (e) { return e.indexOf('mcp__') !== 0; });
    if (RISKY_MODES.indexOf(fm.permissionMode) !== -1) return 'personalizado';
    if (deny.some(function (e) { return e.indexOf('mcp__') !== 0 && builtins.indexOf(e) !== -1; })) return 'personalizado';
    const same = function (a, b) { return a.length === b.length && a.every(function (x) { return b.indexOf(x) !== -1; }); };
    for (let i = 0; i < POWER_LEVELS.length; i++) {
      const l = POWER_LEVELS[i];
      if (l.tools && same(builtins, l.tools)) return l.id;
    }
    return 'personalizado';
  }

  /**
   * Devuelve una copia del frontmatter con el nivel aplicado. Conserva todo lo demás (nombre, modelo, memoria…)
   * y los conectores (mcp__…) que ya estaban permitidos o bloqueados.
   * opts.permissionMode (solo Superagente): 'default' | 'acceptEdits' | 'bypassPermissions'.
   */
  function applyPowerLevel(fm, id, opts) {
    const level = powerLevel(id);
    if (!level) throw new Error('Nivel desconocido: ' + id);
    opts = opts || {};
    const out = Object.assign({}, fm || {});
    const isMcp = function (e) { return e.indexOf('mcp__') === 0; };
    const mcpAllowed = out.tools === undefined || out.tools === null ? [] : parseToolList(out.tools).filter(isMcp);
    if (out.mcpServers) mcpNames(out).forEach(function (n) { const p = mcpToolPattern(n); if (mcpAllowed.indexOf(p) === -1) mcpAllowed.push(p); });
    const deny = parseToolList(out.disallowedTools);
    if (level.tools) {
      out.tools = level.tools.concat(mcpAllowed);
      const keep = deny.filter(function (e) { return level.tools.indexOf(toolBase(e)) === -1; });
      if (keep.length) out.disallowedTools = keep; else delete out.disallowedTools;
      if (RISKY_MODES.indexOf(out.permissionMode) !== -1) delete out.permissionMode;
      out.maxTurns = level.maxTurns;
    } else {
      delete out.tools;
      delete out.disallowedTools;
      delete out.maxTurns;
      const mode = opts.permissionMode || 'default';
      if (!SUPER_MODES.some(function (m) { return m.id === mode; })) throw new Error('Modo de permisos no válido para Superagente: ' + mode);
      if (mode === 'default') delete out.permissionMode; else out.permissionMode = mode;
    }
    return out;
  }

  function slugify(text) {
    return String(text == null ? '' : text)
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64).replace(/-+$/, '');
  }

  /** "claude.ai Gmail" → "mcp__claude_ai_Gmail__*" (Claude Code reemplaza lo que no es [A-Za-z0-9_-] por "_"). */
  function mcpToolPattern(serverName) {
    return 'mcp__' + String(serverName).replace(/[^A-Za-z0-9_-]/g, '_') + '__*';
  }
  function mcpNames(fm) {
    const out = [];
    (fm && Array.isArray(fm.mcpServers) ? fm.mcpServers : []).forEach(function (e) {
      if (typeof e === 'string') out.push(e);
      else if (e && typeof e === 'object') Object.keys(e).forEach(function (k) { out.push(k); });
    });
    return out;
  }

  /**
   * Lee la lista de servidores MCP del usuario desde distintas fuentes y devuelve SOLO nombre, tipo y origen
   * (nunca env, headers, args ni URLs: ahí pueden viajar secretos). Acepta:
   *  - JSON de .mcp.json / settings: { mcpServers: { nombre: {...} } }
   *  - JSON de ~/.claude.json: mcpServers de usuario + projects[ruta].mcpServers (alcance local)
   *  - JSON propio de list-mcp.js: { servers: [{ name, origin, type }] }
   *  - el mapa interno { nombre: { command|url|type } } o una lista de nombres
   *  - texto de `claude mcp list` ("nombre: comando-o-url - ✓ Connected") o nombres sueltos
   */
  function parseMcpInventory(input) {
    const servers = [];
    const seen = {};
    const clean = function (s) { return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 100); };
    const add = function (name, origin, type, status) {
      name = clean(name);
      if (!name) return;
      const key = name + '\u0000' + origin;
      if (seen[key]) return;
      seen[key] = true;
      const entry = { name: name, origin: clean(origin) || 'lista', type: MCP_TYPES.indexOf(type) !== -1 ? type : 'stdio' };
      if (status) entry.status = status;
      servers.push(entry);
    };
    const typeOf = function (cfg) {
      if (cfg && typeof cfg === 'object') return cfg.type || (cfg.url ? 'http' : 'stdio');
      return 'stdio';
    };
    const fromMap = function (map, origin) {
      if (!map || typeof map !== 'object' || Array.isArray(map)) return;
      Object.keys(map).forEach(function (n) { add(n, origin, typeOf(map[n])); });
    };
    const looksLikeMap = function (obj) {
      const keys = Object.keys(obj);
      return keys.length > 0 && keys.every(function (k) { const v = obj[k]; return v && typeof v === 'object' && !Array.isArray(v) && ('command' in v || 'url' in v || 'type' in v); });
    };
    const fromObject = function (data) {
      if (Array.isArray(data)) {
        data.forEach(function (e) {
          if (typeof e === 'string') add(e, 'lista', 'stdio');
          else if (e && typeof e === 'object' && e.name) add(e.name, e.origin || 'lista', e.type, e.status);
        });
        return;
      }
      if (!data || typeof data !== 'object') return;
      if (Array.isArray(data.servers)) { fromObject(data.servers); return; }
      let found = false;
      if (data.mcpServers && typeof data.mcpServers === 'object') { fromMap(data.mcpServers, data.projects ? 'usuario' : 'proyecto'); found = true; }
      if (data.projects && typeof data.projects === 'object') {
        Object.keys(data.projects).forEach(function (p) {
          const proj = data.projects[p];
          if (proj && proj.mcpServers) {
            const base = String(p).split(/[\\/]/).filter(Boolean).pop() || p;
            fromMap(proj.mcpServers, 'local · ' + base);
          }
        });
        found = true;
      }
      if (!found && looksLikeMap(data)) fromMap(data, 'lista');
    };

    if (input && typeof input === 'object') { fromObject(input); return { servers: servers }; }
    const text = String(input == null ? '' : input).trim();
    if (!text) return { servers: servers };
    if (text[0] === '{' || text[0] === '[') {
      try { fromObject(JSON.parse(text)); return { servers: servers }; } catch (e) { /* no era JSON: sigue como texto */ }
    }
    text.split(/\r?\n/).forEach(function (raw) {
      const line = raw.replace(/\u001b\[[0-9;]*m/g, '').trim();
      if (!line || /^(checking|no mcp servers|mcp servers?)\b/i.test(line)) return;
      const m = /^(.+?):\s+(\S.*)$/.exec(line);
      if (m) {
        const rest = m[2];
        const status = /needs auth/i.test(rest) ? 'necesita iniciar sesión' : (/fail|✗|error/i.test(rest) ? 'sin conexión' : (/connected|✓/i.test(rest) ? 'conectado' : ''));
        const type = /^https?:\/\//i.test(rest) ? (/\(sse\)/i.test(rest) ? 'sse' : 'http') : (/^wss?:\/\//i.test(rest) ? 'ws' : 'stdio');
        add(m[1], 'claude mcp list', type, status);
      } else {
        line.split(/[,;]/).forEach(function (n) { n = n.trim(); if (/^[\w.@ -]{1,80}$/.test(n)) add(n, 'lista', 'stdio'); });
      }
    });
    return { servers: servers };
  }

  // ───────────────────────── Resumen de acceso y riesgo ─────────────────────────
  const RISK_RANK = { bajo: 0, medio: 1, alto: 2, maximo: 3 };
  const RISK_LABEL = { bajo: 'Bajo', medio: 'Medio', alto: 'Alto', maximo: 'Máximo' };

  /** Traduce la configuración a "qué puede / qué no puede" en lenguaje simple, con un nivel de riesgo. */
  function summarizeAccess(fm) {
    fm = fm || {};
    const inherit = fm.tools === undefined || fm.tools === null;
    const allow = inherit ? [] : parseToolList(fm.tools).map(toolBase);
    const deny = parseToolList(fm.disallowedTools).map(toolBase);
    const usable = function (name) {
      if (deny.indexOf(name) !== -1) return false;
      if (inherit || allow.indexOf(name) !== -1) return true;
      return !!fm.memory && (name === 'Read' || name === 'Write' || name === 'Edit');
    };
    const groupTools = function (id) { return TOOL_GROUPS.filter(function (g) { return g.id === id; })[0].tools; };
    const catOn = function (id) { return groupTools(id).some(usable); };
    const servers = mcpNames(fm);
    const mcpOn = inherit || allow.some(function (e) { return e.indexOf('mcp__') === 0; });

    const can = [], cannot = [], notes = [];
    [['read', 'Leer y buscar en los archivos del proyecto', 'No puede leer archivos', 'bajo'],
      ['write', 'Crear y modificar archivos', 'No puede crear ni modificar archivos', 'medio'],
      ['shell', 'Ejecutar comandos en la computadora', 'No puede ejecutar comandos', 'alto'],
      ['web', 'Buscar y abrir páginas de internet', 'No puede salir a internet', 'medio'],
      ['delegate', 'Pasar tareas a otros agentes', 'No puede delegar en otros agentes', 'medio']].forEach(function (d) {
      if (catOn(d[0])) can.push({ id: d[0], text: d[1], risk: d[3] }); else cannot.push({ id: d[0], text: d[2] });
    });
    if (mcpOn) can.push({ id: 'mcp', text: servers.length ? 'Usar conectores externos: ' + servers.join(', ') : (inherit ? 'Usar todos los conectores (MCP) disponibles' : 'Usar conectores externos (MCP)'), risk: 'medio' });
    else cannot.push({ id: 'mcp', text: 'No puede usar conectores externos' });
    if (fm.memory) can.push({ id: 'memory', text: 'Recordar cosas entre conversaciones (memoria ' + ({ user: 'personal', project: 'del proyecto', local: 'local' }[fm.memory] || fm.memory) + ')', risk: 'medio' });

    let level = 'bajo';
    const bump = function (r) { if (RISK_RANK[r] > RISK_RANK[level]) level = r; };
    can.forEach(function (c) { bump(c.risk); });
    if (inherit) { bump('alto'); notes.push({ tone: 'bad', text: 'No se limitó la lista de herramientas: hereda todas, incluidos comandos y conectores.' }); }
    const mode = fm.permissionMode;
    if (mode === 'bypassPermissions') {
      bump(inherit || catOn('shell') ? 'maximo' : 'alto');
      notes.push({ tone: 'bad', text: inherit || catOn('shell')
        ? 'Superagente sin frenos: puede ejecutar comandos, borrar, instalar o enviar cosas sin preguntarte. Usalo solo en una máquina o carpeta aislada.'
        : 'Actúa sin pedir confirmación (modo sin controles).' });
    }
    else if (mode === 'auto') { bump('medio'); notes.push({ tone: 'warn', text: 'Un revisor automático aprueba sus acciones en lugar de preguntarte.' }); }
    else if (mode === 'acceptEdits') { bump('medio'); notes.push({ tone: 'warn', text: 'Acepta cambios de archivos sin preguntar cada vez.' }); }
    else if (mode === 'dontAsk') notes.push({ tone: 'good', text: 'Rechaza automáticamente todo lo que pediría permiso.' });
    else if (mode === 'plan') notes.push({ tone: 'good', text: 'Solo planifica: no hace cambios.' });
    if (!inherit && servers.length && !mcpOn) notes.push({ tone: 'warn', text: 'Hay conectores elegidos, pero la lista de herramientas permitidas no los incluye: no los va a poder usar.' });
    deny.filter(function (e) { return e.indexOf('mcp__') === 0; }).forEach(function (e) { notes.push({ tone: 'good', text: 'Conector bloqueado: ' + e }); });
    if (fm.maxTurns !== undefined && fm.maxTurns !== null) notes.push({ tone: 'good', text: 'Se detiene después de ' + fm.maxTurns + ' pasos.' });
    else notes.push({ tone: 'info', text: 'Sin límite de pasos: en tareas largas puede gastar más de lo esperado.' });
    if (fm.hooks && Object.keys(fm.hooks).length) notes.push({ tone: 'info', text: 'Tiene controles propios (hooks): scripts que corren antes o después de usar herramientas.' });
    if (fm.isolation === 'worktree') notes.push({ tone: 'good', text: 'Trabaja en una copia aislada del proyecto.' });
    if (fm.background === true) notes.push({ tone: 'info', text: 'Corre en segundo plano.' });

    const checklist = [
      { ok: !catOn('write') && !catOn('shell'), text: 'Solo lectura: no modifica archivos' },
      { ok: !catOn('shell'), text: 'No ejecuta comandos' },
      { ok: !catOn('web'), text: 'No sale a internet' },
      { ok: !mcpOn, text: 'Sin conectores externos' },
      { ok: !inherit, text: 'Herramientas limitadas de forma explícita' },
      { ok: mode !== 'bypassPermissions', text: 'Pide confirmación (sin modo "sin controles")' },
      { ok: fm.maxTurns !== undefined && fm.maxTurns !== null, text: 'Tiene un límite de pasos' },
    ];
    return { level: level, power: powerLevelOf(fm), can: can, cannot: cannot, notes: notes, checklist: checklist };
  }

  /** Ficha en texto plano para que TI / Compliance apruebe el agente antes de habilitarlo. */
  function accessCard(agent, opts) {
    const fm = (agent && agent.frontmatter) || {};
    const sum = summarizeAccess(fm);
    const lines = [];
    lines.push('# Ficha de seguridad: ' + (fm.name || 'agente sin nombre'));
    lines.push('');
    if (fm.description) lines.push('**Para qué sirve:** ' + String(fm.description).trim(), '');
    lines.push('**Dónde se guarda:** ' + agentPath(fm.name, (opts && opts.scope) || 'project'));
    const pl = powerLevel(sum.power);
    lines.push('**Nivel de poder:** ' + (pl ? pl.emoji + ' ' + pl.label + ' (' + pl.tagline.toLowerCase() + ')' : 'Personalizado'));
    lines.push('**Nivel de riesgo:** ' + RISK_LABEL[sum.level]);
    lines.push('', '## Puede');
    sum.can.forEach(function (c) { lines.push('- ' + c.text); });
    if (!sum.can.length) lines.push('- (nada)');
    lines.push('', '## No puede');
    sum.cannot.forEach(function (c) { lines.push('- ' + c.text); });
    if (!sum.cannot.length) lines.push('- (sin restricciones)');
    lines.push('', '## Controles');
    sum.checklist.forEach(function (c) { lines.push('- [' + (c.ok ? 'x' : ' ') + '] ' + c.text); });
    if (sum.notes.length) {
      lines.push('', '## A tener en cuenta');
      sum.notes.forEach(function (n) { lines.push('- ' + n.text); });
    }
    lines.push('', '_Generado con la Fábrica de agentes. Recomendamos que una persona lo revise antes de habilitarlo._');
    return lines.join('\n') + '\n';
  }

  // ───────────────────────── Mis agentes: los que ya existen en la cuenta ─────────────────────────
  const SECRET_RE = /(api[_-]?key|token|secret|password|passwd|bearer|authorization)/i;
  /** ¿El frontmatter trae algo que parezca una clave? (conectores definidos a mano con env/headers, o valores con nombres sensibles) */
  function hasSecrets(fm) {
    fm = fm || {};
    const inline = Array.isArray(fm.mcpServers) ? fm.mcpServers.filter(isObj) : [];
    if (inline.some(function (o) { return Object.keys(o).some(function (k) { const c = o[k]; return isObj(c) && (c.env || c.headers); }); })) return true;
    let found = false;
    (function walk(v, key) {
      if (found) return;
      if (isObj(v)) Object.keys(v).forEach(function (k) { walk(v[k], k); });
      else if (Array.isArray(v)) v.forEach(function (x) { walk(x, key); });
      else if (typeof v === 'string' && ((key && SECRET_RE.test(key)) || /\b(sk|ghp|gho|xox[abp])[-_][A-Za-z0-9_-]{12,}/.test(v))) found = true;
    })(fm, '');
    return found;
  }

  /**
   * Ficha de un agente existente para la lista "Mis agentes": quién es, dónde está, nivel de poder y riesgo.
   * meta: { scope: 'user'|'project', file: 'x.md', path: ruta para mostrar, abs?: ruta absoluta }.
   * opts.redact: no incluye el contenido si parece tener claves (para publicar la página fuera de la máquina).
   */
  function agentEntry(text, meta, opts) {
    meta = meta || {}; opts = opts || {};
    const parsed = parseAgentFile(text);
    const fm = parsed.frontmatter;
    const e = { scope: meta.scope || 'project', file: meta.file || '', path: meta.path || meta.file || '' };
    if (meta.abs) e.abs = meta.abs;
    if (!fm) {
      e.name = String(meta.file || '').replace(/\.md$/i, '');
      e.broken = true;
      e.problem = parsed.issues.map(function (i) { return i.message; }).join(' ') || 'No se pudo leer el encabezado.';
      e.content = text;
      return e;
    }
    e.name = typeof fm.name === 'string' && fm.name ? fm.name : String(meta.file || '').replace(/\.md$/i, '');
    if (typeof fm.description === 'string') e.description = fm.description.trim();
    if (COLORS.indexOf(fm.color) !== -1) e.color = fm.color;
    const sum = summarizeAccess(fm);
    e.power = sum.power; e.risk = sum.level;
    // Rasgos para el organigrama (no hacen falta para editar: salen del encabezado, aunque el contenido quede oculto).
    if (typeof fm.model === 'string' && fm.model) e.model = fm.model;
    if (fm.memory) e.memory = String(fm.memory);
    if (fm.tools === undefined || fm.tools === null || fm.tools === '') e.allTools = true;
    const toolList = parseToolList(fm.tools);
    const servers = {};
    toolList.forEach(function (x) { const m = /^mcp__([^_]+(?:_[^_]+)*?)__/.exec(toolBase(x)); if (m) servers[m[1]] = true; });
    if (fm.mcpServers && typeof fm.mcpServers === 'object') Object.keys(fm.mcpServers).forEach(function (k) { servers[k] = true; });
    e.connectors = Object.keys(servers).length;
    e.toolCount = toolList.filter(function (x) { return !/^mcp__/.test(toolBase(x)) && toolBase(x) !== 'Agent' && toolBase(x) !== 'Task'; }).length;
    const split = splitTeamTools(toolList.map(function (x) { return /^Task\(/.test(x) ? 'Agent(' + x.slice(5) : (x === 'Task' ? 'Agent' : x); }));
    const delegates = split.delegate.slice();
    if (delegates.length) e.delegates = delegates;
    if (toolList.some(function (x) { return toolBase(x) === 'Agent' || toolBase(x) === 'Task'; })) e.canDelegate = true;
    const diags = validate({ frontmatter: fm, body: parsed.body }, { scope: e.scope });
    e.errors = diags.filter(function (d) { return d.level === 'error'; }).length;
    e.warnings = diags.filter(function (d) { return d.level === 'warn'; }).length;
    if (opts.redact && hasSecrets(fm)) e.locked = true;
    else e.content = text;
    return e;
  }

  // ───────────────────────── Organigrama: quién le pasa trabajo a quién ─────────────────────────
  /** Subagentes que ya trae Claude Code: delegarles no arma un equipo propio. */
  const BUILTIN_AGENTS = ['explore', 'plan', 'general-purpose', 'statusline-setup', 'claude-code-guide', 'web-fetch'];
  const DELEGATION_WORDS = /\b(deleg\w*|deriv\w*|pas[aá]\w*|deriv|consult\w*|llam\w*|invoc\w*|coordin\w*|escal\w*|asign\w*|ped[ií]\w*|deleg|hand\s?off|handoff|call|ask|route|hand|forward|escalate|dispatch|invoke|loop in|enviá\w*|envi\w*|mand\w*|encarg\w*|report\w*|entreg\w*)\b/i;
  function escapeRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  /** ¿La línea nombra a este agente como compañero (no como parte de otra palabra)? */
  function namesAgent(line, name) {
    const re = new RegExp('(^|[^\\p{L}\\p{N}_-])' + escapeRe(name) + '(?![\\p{L}\\p{N}_-])', 'iu');
    return re.test(line);
  }
  /**
   * Arma el organigrama con los agentes de agentEntry(): quién puede llamar a quién.
   *  - "declared": lo dice en sus herramientas (Agent(a, b)) o en su bloque "Trabajo en equipo".
   *  - "mention": su texto nombra a otro agente en una frase donde delega, consulta o deriva.
   *  - "report": al terminar le entrega su resultado a otro (bloque de equipo).
   * Devuelve { nodes, edges, levels, loose }: solo entran los que están vinculados; el resto va en "loose".
   * Cada nodo: { i (posición en la lista), ghost, name, level, col, coordinator }. Las aristas llevan `back: true`
   * cuando cierran un ciclo (A llama a B y B a A), para dibujarlas aparte.
   */
  function agentGraph(list) {
    list = (list || []);
    const entries = list.map(function (a, i) { return { a: a, i: i }; }).filter(function (x) { return x.a && x.a.name && !x.a.broken; });
    const byName = {};
    entries.forEach(function (x) { const k = x.a.name.toLowerCase(); (byName[k] = byName[k] || []).push(x); });
    function resolve(name, from) {
      let n = String(name || '').trim(), plug = '';
      const c = n.indexOf(':');
      if (c > 0) { plug = n.slice(0, c).toLowerCase(); n = n.slice(c + 1); }
      const cands = (byName[n.toLowerCase()] || []).filter(function (x) { return x.i !== from.i; });
      if (!cands.length) return null;
      const rank = function (x) {
        if (plug && String(x.a.plugin || '').toLowerCase() === plug) return 0;
        if (from.a.plugin && x.a.plugin === from.a.plugin) return 1;
        return x.a.scope === 'project' ? 2 : x.a.scope === 'user' ? 3 : 4;
      };
      return cands.slice().sort(function (p, q) { return rank(p) - rank(q); })[0];
    }
    const nodes = {}, edges = [], seen = {}, builtins = {};
    function node(x) { return nodes[x.i] || (nodes[x.i] = { i: x.i, ghost: false, name: x.a.name, plugin: x.a.plugin || '', out: [], inn: [] }); }
    function ghost(name) { const k = 'g:' + name.toLowerCase(); return nodes[k] || (nodes[k] = { i: k, ghost: true, name: name, out: [], inn: [] }); }
    function link(from, target, kind, label) {
      const t = target.a ? node(target) : target;
      const f = node(from);
      const key = f.i + '>' + t.i + (kind === 'report' ? 'r' : '');
      if (seen[key]) { if (label && !seen[key].label) seen[key].label = label; return; }
      const e = { from: f.i, to: t.i, kind: kind, label: label || '' };
      seen[key] = e; edges.push(e); f.out.push(t.i); t.inn.push(f.i);
    }
    entries.forEach(function (x) {
      const parsed = x.a.content ? parseAgentFile(x.a.content) : null;
      const team = parsed ? extractTeam(parsed.body).team : null;
      const done = {};
      const addDeclared = function (name, label) {
        const t = resolve(name, x);
        if (!t && BUILTIN_AGENTS.indexOf(String(name).trim().toLowerCase()) !== -1) {
          // Los que trae Claude Code no son parte del equipo: se anotan en la tarjeta, no en el árbol.
          const b = builtins[x.i] = builtins[x.i] || [];
          if (b.indexOf(name) === -1) b.push(name);
          return;
        }
        const k = (t ? t.i : 'g:' + name.toLowerCase());
        if (done[k]) { if (label) { const ed = edges.filter(function (e) { return e.from === x.i && e.to === k; })[0]; if (ed && !ed.label) ed.label = label; } return; }
        done[k] = true;
        link(x, t || ghost(name), 'declared', label);
      };
      (x.a.delegates || []).forEach(function (n) { addDeclared(n, ''); });
      if (team) team.delegate.forEach(function (d) { addDeclared(d.name, d.when); });
      if (team && team.report) {
        const t = resolve(team.report, x);
        if (t) done[t.i] = true;
        link(x, t || ghost(team.report), 'report', team.reportWhat || '');
      }
      // Menciones en el texto: solo si la frase también habla de delegar, consultar o derivar.
      if (parsed) {
        const lines = parsed.body.split('\n');
        entries.forEach(function (y) {
          if (y.i === x.i || y.a.name.length < 3) return;
          if (resolve(y.a.name, x) !== y) return; // si hay homónimos, vale el más cercano
          if (done[y.i]) return;
          const hit = lines.filter(function (l) { return DELEGATION_WORDS.test(l) && namesAgent(l, y.a.name); })[0];
          if (hit) { done[y.i] = true; link(x, y, 'mention', ''); }
        });
      }
    });
    const ids = Object.keys(nodes).map(function (k) { return nodes[k].i; });
    const inGraph = {}; ids.forEach(function (id) { inGraph[id] = nodes[id]; });
    // Ciclos: se aceptan primero las aristas declaradas, después las entregas y por último las menciones;
    // la que cerraría un ciclo con las ya aceptadas queda aparte (`back`) y se dibuja al costado.
    const order = ids.slice().sort(function (p, q) { return String(inGraph[p].name).localeCompare(String(inGraph[q].name)); });
    const accepted = {};
    function reaches(from, to) {
      const stack = [from], vis = {};
      while (stack.length) {
        const cur = stack.pop();
        if (cur === to) return true;
        if (vis[cur]) continue; vis[cur] = true;
        (accepted[cur] || []).forEach(function (n) { stack.push(n); });
      }
      return false;
    }
    const PRIORITY = { declared: 0, report: 1, mention: 2 };
    const declOut = {}, declIn = {};
    edges.forEach(function (e) { if (e.kind === 'declared') { declOut[e.from] = true; declIn[e.to] = true; } });
    edges.map(function (e, k) { return { e: e, k: k }; })
      .sort(function (p, q) { return (PRIORITY[p.e.kind] - PRIORITY[q.e.kind]) || (p.k - q.k); })
      .forEach(function (x) {
        // Una mención o entrega no puede poner por debajo de otro a quien ya encabeza un equipo declarado.
        const heads = x.e.kind !== 'declared' && declOut[x.e.to] && !declIn[x.e.to];
        if (heads || reaches(x.e.to, x.e.from)) x.e.back = true;
        else (accepted[x.e.from] = accepted[x.e.from] || []).push(x.e.to);
      });
    const acceptedIn = {}; edges.forEach(function (e) { if (!e.back) acceptedIn[e.to] = (acceptedIn[e.to] || 0) + 1; });
    // Nivel = camino más largo desde la raíz, sin contar las aristas que cierran ciclos.
    const level = {}; ids.forEach(function (id) { level[id] = 0; });
    for (let pass = 0; pass < ids.length + 1; pass++) {
      let moved = false;
      edges.forEach(function (e) { if (!e.back && level[e.to] < level[e.from] + 1) { level[e.to] = level[e.from] + 1; moved = true; } });
      if (!moved) break;
    }
    const maxLevel = ids.reduce(function (m, id) { return Math.max(m, level[id]); }, 0);
    const levels = []; for (let l = 0; l <= maxLevel; l++) levels.push([]);
    order.slice().sort(function (p, q) { return String(inGraph[p].name).localeCompare(String(inGraph[q].name)); }).forEach(function (id) { levels[level[id]].push(id); });
    // Orden dentro de cada fila: cerca del promedio de sus padres (unas pasadas bastan).
    const pos = {};
    function reindex() { levels.forEach(function (row) { row.forEach(function (id, k) { pos[id] = k; }); }); }
    reindex();
    for (let sweep = 0; sweep < 4; sweep++) {
      levels.forEach(function (row, l) {
        if (!l) return;
        const bary = {};
        row.forEach(function (id) {
          const ps = edges.filter(function (e) { return e.to === id && !e.back && level[e.from] < l; }).map(function (e) { return pos[e.from]; });
          bary[id] = ps.length ? ps.reduce(function (s, v) { return s + v; }, 0) / ps.length : pos[id];
        });
        row.sort(function (p, q) { return (bary[p] - bary[q]) || (pos[p] - pos[q]); });
        row.forEach(function (id, k) { pos[id] = k; });
      });
    }
    const outNodes = ids.map(function (id) {
      const n = inGraph[id];
      return { i: n.i, ghost: n.ghost, name: n.name, plugin: n.plugin || '', builtins: builtins[id] || [], level: level[id], col: pos[id],
        coordinator: !!(accepted[id] && accepted[id].length) && !acceptedIn[id], outs: n.out.length, ins: n.inn.length };
    });
    const loose = entries.filter(function (x) { return !nodes[x.i]; }).map(function (x) { return x.i; });
    return { nodes: outNodes, edges: edges, levels: levels, loose: loose };
  }

  // ───────────────────────── Armar el agente desde una descripción en lenguaje natural ─────────────────────────
  /**
   * Pedido para Claude: a partir de lo que la persona contó (escrito o dictado), devolver la configuración en JSON.
   * ctx: { connectors: [nombres de conectores disponibles], current: frontmatter actual (opcional) }
   */
  function describePrompt(text, ctx) {
    ctx = ctx || {};
    const conns = (ctx.connectors || []).filter(Boolean);
    const toolLines = TOOLS.map(function (t) { const p = TOOL_PLAIN[t.name] || [t.name, '']; return '- ' + t.name + ': ' + p[0] + (p[1] ? ' (' + p[1] + ')' : ''); });
    return [
      'Sos un experto en diseñar subagentes de Claude Code para equipos de empresa y gente no técnica.',
      'Una persona describió con sus palabras (puede ser un dictado, con errores de transcripción) el agente que quiere. Armá la configuración completa.',
      '',
      '<descripcion>', String(text || '').trim(), '</descripcion>',
      '',
      'Reglas:',
      '- Mínimo privilegio: dale solo las herramientas que la tarea necesita. Si solo tiene que leer, consultar o analizar: Read, Grep, Glob y nada que escriba.',
      '- Escribir archivos (Write, Edit), ejecutar comandos (Bash, PowerShell) o salir a internet (WebFetch, WebSearch) solo si la descripción lo pide claramente.',
      '- Conectores: usá solo nombres de la lista de conectores disponibles, y solo si la tarea los necesita.',
      '- Lo que la persona dice que NO debe hacer va a "disallowedTools" (si es una herramienta) y a los límites del cuerpo.',
      '- Nunca uses permissionMode "bypassPermissions" ni "auto". Dejalo vacío salvo que la descripción pida algo distinto.',
      '- "memory" solo si pide que aprenda o recuerde entre conversaciones (y tené en cuenta que eso le da permiso de escribir sus notas).',
      '- model: haiku para tareas simples y repetitivas, sonnet por defecto, opus para razonamiento difícil.',
      '- maxTurns: un número razonable (10 para consultas cortas, 20-30 para el día a día, 40+ para trabajos largos).',
      '- body: el system prompt en el idioma de la descripción, en segunda persona, con: rol en una frase, pasos al ser invocado, criterios verificables, formato de salida y límites. Concreto, sin textos entre corchetes para completar, sin inventar datos que no estén en la descripción.',
      '- description: qué hace + cuándo usarlo, en una o dos oraciones; si conviene que Claude lo llame solo, terminá con "Usalo proactivamente cuando…".',
      '- name: en minúsculas con guiones (ej. "asistente-rrhh"). Si la persona le puso un nombre propio (ej. "Ruben"), usalo.',
      '- assumptions: lo que supusiste porque no estaba claro. questions: dudas importantes para confirmar con la persona (máximo 3).',
      '',
      'Herramientas disponibles (usá exactamente estos nombres):', toolLines.join('\n'),
      '',
      'Conectores disponibles: ' + (conns.length ? conns.join(', ') : 'ninguno'),
      '',
      'Respondé SOLO con un objeto JSON con esta forma:',
      '{"name":"...","description":"...","color":"' + COLORS.join('|') + '","model":"haiku|sonnet|opus|fable","effort":"|low|medium|high|xhigh|max","maxTurns":20,"permissionMode":"|default|acceptEdits|plan|dontAsk","memory":"|user|project|local","tools":["Read"],"connectors":[],"disallowedTools":[],"body":"...","assumptions":["..."],"questions":["..."]}'
    ].join('\n');
  }
  /**
   * Segunda vuelta de "Contale qué agente querés": la persona contestó las dudas, destildó supuestos o agregó algo.
   * feedback: { answers: [{ question, answer }], accepted: [supuesto], rejected: [supuesto], extra: [texto] }
   * Devuelve un pedido con el mismo formato de respuesta que describePrompt.
   */
  function refinePrompt(text, currentMd, feedback, ctx) {
    const f = feedback || {};
    const list = function (v) { return (v || []).map(function (x) { return String(x || '').trim(); }).filter(Boolean); };
    const answers = (f.answers || []).filter(function (a) { return a && String(a.answer || '').trim(); });
    const accepted = list(f.accepted), rejected = list(f.rejected), extra = list(f.extra);
    const block = ['Esta es una SEGUNDA vuelta: ya armaste una configuración y la persona la está validando.', '',
      '<configuracion_actual>', String(currentMd || '').trim(), '</configuracion_actual>', ''];
    if (answers.length) block.push('<respuestas>', answers.map(function (a) { return '- ' + String(a.question).trim() + '\n  Respuesta: ' + String(a.answer).trim(); }).join('\n'), '</respuestas>', '');
    if (accepted.length) block.push('Supuestos que confirmó (mantenelos y no los vuelvas a listar):', accepted.map(function (x) { return '- ' + x; }).join('\n'), '');
    if (rejected.length) block.push('Supuestos que RECHAZÓ (sacalos de la configuración y de las instrucciones):', rejected.map(function (x) { return '- ' + x; }).join('\n'), '');
    if (extra.length) block.push('<aclaraciones>', extra.join('\n'), '</aclaraciones>', '');
    block.push('Partí de la configuración actual y cambiá solo lo que estas respuestas piden. No repitas preguntas ya respondidas: si no quedan dudas, dejá "questions" vacío.', '');
    const base = describePrompt(text || 'La persona no dejó una descripción: usá la configuración actual como punto de partida.', ctx);
    const at = base.indexOf('Reglas:');
    return base.slice(0, at) + block.join('\n') + '\n' + base.slice(at);
  }
  /** Parte un texto largo en trozos de hasta maxBytes (UTF-8), cortando por renglones: un comentario admite 4 KiB. */
  function commentParts(text, maxBytes) {
    const max = maxBytes || 3900;
    const size = function (str) { return new TextEncoder().encode(str).length; };
    const clean = String(text || '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '');
    const parts = []; let cur = '';
    clean.split(/(?<=\n)/).forEach(function (line) {
      if (size(cur + line) <= max) { cur += line; return; }
      if (cur) { parts.push(cur); cur = ''; }
      if (size(line) <= max) { cur = line; return; }
      Array.from(line).forEach(function (ch) { if (size(cur + ch) > max) { parts.push(cur); cur = ''; } cur += ch; });
    });
    if (cur) parts.push(cur);
    return parts;
  }
  /** Limpia la respuesta de Claude y la convierte en { frontmatter, body, connectors, assumptions, questions, dropped }. */
  function configFromDescription(raw, ctx) {
    ctx = ctx || {};
    const r = raw && typeof raw === 'object' ? raw : {};
    const str = function (v) { return typeof v === 'string' ? v.trim() : ''; };
    const arr = function (v) { return Array.isArray(v) ? v.map(function (x) { return String(x).trim(); }).filter(Boolean) : (typeof v === 'string' ? parseToolList(v) : []); };
    const dropped = [];
    const fm = {};
    let name = slugify(str(r.name));
    if (!name || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) name = 'mi-agente';
    fm.name = name;
    fm.description = str(r.description).replace(/\s*\n\s*/g, ' ') || 'Agente creado a partir de una descripción.';
    const known = TOOLS.map(function (t) { return t.name; });
    const tools = arr(r.tools).filter(function (t) { if (known.indexOf(t) !== -1) return true; dropped.push('herramienta desconocida: ' + t); return false; });
    const available = (ctx.connectors || []);
    const connectors = arr(r.connectors).filter(function (c) {
      const hit = available.length ? available.indexOf(c) !== -1 : true;
      if (!hit) dropped.push('conector que no tenés: ' + c);
      return hit;
    });
    fm.tools = tools.concat(connectors.map(mcpToolPattern));
    const disallowed = arr(r.disallowedTools).filter(function (t) { return fm.tools.indexOf(t) === -1; });
    if (disallowed.length) fm.disallowedTools = disallowed;
    const model = str(r.model).toLowerCase();
    if (MODEL_ALIASES.indexOf(model) !== -1) fm.model = model;
    const effort = str(r.effort).toLowerCase();
    if (EFFORTS.indexOf(effort) !== -1) fm.effort = effort;
    const turns = parseInt(r.maxTurns, 10);
    if (turns > 0) fm.maxTurns = Math.min(turns, 200);
    const pm = str(r.permissionMode);
    if (pm === 'bypassPermissions' || pm === 'auto') dropped.push('modo de permisos "' + pm + '" (demasiado riesgoso para arrancar)');
    else if (PERMISSION_MODES.indexOf(pm) !== -1 && pm !== 'manual') fm.permissionMode = pm;
    const mem = str(r.memory).toLowerCase();
    if (MEMORY_SCOPES.indexOf(mem) !== -1) fm.memory = mem;
    const color = str(r.color).toLowerCase();
    if (COLORS.indexOf(color) !== -1) fm.color = color;
    if (connectors.length) fm.mcpServers = connectors.slice();
    let body = str(r.body).replace(/\r/g, '');
    if (!body) body = 'Sos ' + name + '. ' + fm.description + '\n';
    return { frontmatter: fm, body: body.replace(/\s+$/, '') + '\n', connectors: connectors,
      assumptions: arr(r.assumptions).slice(0, 8), questions: arr(r.questions).slice(0, 3), dropped: dropped };
  }

  // ───────────────────────── Empaquetar como plugin (Cowork y Claude Code) ─────────────────────────
  // Cowork lo instala desde Personalizar → Plugins → Agregar → Subir plugin (un .zip de la carpeta).
  const PLUGIN_IGNORED = ['permissionMode', 'hooks', 'mcpServers', 'initialPrompt'];
  const PLUGIN_RESERVED = /^(claude|anthropic|anthropics|cc-plugin)-|^(claude|anthropic|anthropics|claude-code|claude-mods)$/i;
  function pluginNameIssues(name) {
    const out = [];
    if (!name) out.push('Falta el nombre del plugin.');
    else {
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) out.push('Usá minúsculas, números y guiones (ej. politicas-rrhh).');
      if (PLUGIN_RESERVED.test(name) || /(^|-)official(-|$)/i.test(name) && /claude|anthropic/i.test(name)) out.push('Ese nombre está reservado para plugins de Anthropic: elegí otro.');
    }
    return out;
  }
  function titleCase(name) { return String(name || '').split('-').filter(Boolean).map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(' '); }
  /** Nombre del comando del plugin que pone a la conversación a trabajar como el agente: /<plugin>:agente. */
  const COMMAND_NAME = 'agente';
  const COMMAND_FILE = 'commands/' + COMMAND_NAME + '.md';
  const LEGACY_COMMAND_FILES = ['commands/principal.md']; // hasta la 1.4 se llamaba /<plugin>:principal
  /** Comando que hace que la conversación actual trabaje como este agente (en Cowork es la única forma). */
  function principalCommand(fm, body) {
    const name = fm.name || 'agente';
    const tools = fm.tools !== undefined && fm.tools !== null ? parseToolList(fm.tools) : null;
    const denied = parseToolList(fm.disallowedTools);
    const lines = ['---', 'description: ' + JSON.stringify('Usar a ' + titleCase(name) + ' como asistente principal de esta conversación'),
      'argument-hint: "[tu pedido]"', '---', '',
      'A partir de ahora y hasta que te pida volver a la normalidad, en esta conversación trabajás como el agente "' + name + '". Seguí sus instrucciones:', '',
      '<instrucciones-del-agente>', String(body || '').trim(), '</instrucciones-del-agente>', ''];
    if (tools) lines.push('Usá solo estas herramientas: ' + tools.join(', ') + '.');
    if (denied.length) lines.push('No uses: ' + denied.join(', ') + '.');
    lines.push('', 'Si junto al comando vino un pedido, respondelo ya como ' + name + ': $ARGUMENTS');
    return lines.join('\n') + '\n';
  }
  /**
   * Archivos del plugin. opts: { pluginName, displayName, description, author, version, command (bool) }.
   * (No se genera settings.json con "agent": Claude Code lo marca en desuso dentro de plugins.)
   * Devuelve { files: {ruta: texto}, dropped: [campos que se sacaron], issues: [problemas del nombre], agentRef }.
   */
  function pluginFiles(agent, opts) {
    opts = opts || {};
    const fm = Object.assign({}, agent.frontmatter || {});
    const dropped = PLUGIN_IGNORED.filter(function (k) { return fm[k] !== undefined; });
    dropped.forEach(function (k) { delete fm[k]; });
    const pluginName = opts.pluginName || fm.name;
    const manifest = { name: pluginName, displayName: opts.displayName || titleCase(pluginName), version: opts.version || '1.0.0',
      description: opts.description || fm.description || '' };
    if (opts.author && opts.author.name) manifest.author = opts.author;
    const files = {};
    files['.claude-plugin/plugin.json'] = JSON.stringify(manifest, null, 2) + '\n';
    files['agents/' + fm.name + '.md'] = emitAgentFile({ frontmatter: fm, body: agent.body || '' });
    if (opts.command) files[COMMAND_FILE] = principalCommand(fm, agent.body);
    const ref = pluginName + ':' + fm.name, disp = manifest.displayName;
    files['README.md'] = ['# ' + disp, '', manifest.description, '',
      '## Cómo se usa', '',
      '- **Como ayudante (subagente):** pedile a Claude algo que encaje con su descripción y lo llama solo, o nombralo con `@agent-' + ref + '`.',
      opts.command ? '- **Como asistente principal de la conversación:** escribí `/' + pluginName + ':agente` (podés sumar tu pedido después del comando). Funciona en Cowork y en Claude Code.' : null,
      '- **Siempre como principal en Claude Code:** abrí Claude Code con `claude --agent ' + ref + '`, o agregá `"agent": "' + ref + '"` en tu `.claude/settings.json`.',
      '', '## Instalación', '',
      '- **Cowork:** Personalizar → Plugins → Agregar → Subir plugin, y elegí el .zip.',
      '- **Claude Code:** descomprimí el .zip y corré `claude --plugin-dir <carpeta>`, o publicalo en un marketplace de tu equipo.',
      dropped.length ? '\n> Estos ajustes del agente no se aplican dentro de un plugin y se sacaron: ' + dropped.join(', ') + '. Los conectores se activan desde la pestaña Conectores del plugin o de tu cuenta.' : null,
      '', 'Hecho con la Fábrica de agentes.'].filter(function (l) { return l !== null; }).join('\n') + '\n';
    return { files: files, dropped: dropped, issues: pluginNameIssues(pluginName), agentRef: pluginName + ':' + fm.name, commandRef: '/' + pluginName + ':' + COMMAND_NAME };
  }
  /**
   * Pedido para pegar en el chat de Cowork: Claude arma <plugin>.plugin con make-plugin.js y lo deja en la carpeta
   * de salida de la sesión, donde el chat lo muestra con el botón para instalarlo.
   * opts: { pluginName, author, command }
   */
  function coworkInstallPrompt(md, opts) {
    opts = opts || {};
    const parsed = parseAgentFile(md);
    const name = (parsed.frontmatter && parsed.frontmatter.name) || 'agente';
    const plugin = opts.pluginName || name;
    const args = [name + '.md'];
    if (plugin !== name) args.push('--name ' + plugin);
    if (opts.author) args.push('--author "' + String(opts.author).replace(/["\\$`]/g, '') + '"');
    if (opts.command === false) args.push('--no-command');
    args.push('--cowork --out <tu carpeta de salida>');
    return 'Instalame este agente en Cowork como plugin "' + plugin + '", con la skill agent-builder: guardalo como ' + name +
      '.md en una carpeta temporal, validalo y corré\n\n    node <skill>/scripts/make-plugin.js ' + args.join(' ') +
      '\n\npara que me aparezca en el chat el plugin con el botón para instalarlo.\n\n```md\n' + md.replace(/\n?$/, '\n') + '```\n';
  }
  /**
   * Pedido para guardar los cambios de un agente que vive en un plugin subido a la cuenta ("My Uploads"):
   * Claude rearma el plugin completo (con todo lo que ya tenía) cambiando solo ese agente, y el usuario lo
   * instala encima (en Cowork, con el botón del chat; si no, subiendo el .zip en Personalizar → Plugins).
   * opts: { plugin, file }
   */
  function pluginUpdatePrompt(md, opts) {
    opts = opts || {};
    const plugin = opts.plugin || 'plugin', file = opts.file || 'agente.md';
    return 'Actualizá mi plugin "' + plugin + '" (lo subí a mi cuenta) con esta versión del agente agents/' + file +
      ', con la skill agent-builder: guardala en una carpeta temporal, mostrame las diferencias con la actual, validala y corré\n\n' +
      '    node <skill>/scripts/update-plugin.js ' + plugin + ' --agent ' + file + ' --from <archivo guardado> --cowork --out <tu carpeta de salida>\n\n' +
      'Rearma el plugin completo (no pierde sus otras skills ni agentes) y sube la versión. En Cowork me aparece en el chat con el botón ' +
      'para instalarlo encima del actual; si no estás en Cowork, armá el .zip (sin --cowork) y decime dónde quedó para subirlo en ' +
      'Personalizar → Plugins.\n\n```md\n' + md.replace(/\n?$/, '\n') + '```\n';
  }
  /** ZIP sin compresión (método "store"). files: {ruta: texto o bytes (Uint8Array / Buffer)}. Devuelve Uint8Array. */
  const CRC_TABLE = (function () { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(bytes) { let c = 0xFFFFFFFF; for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function utf8(str) { return new TextEncoder().encode(str); }
  function zipFiles(files, date) {
    const d = date || new Date();
    const dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (Math.floor(d.getSeconds() / 2));
    const dosDate = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    const locals = [], centrals = []; let offset = 0;
    Object.keys(files).forEach(function (path) {
      const name = utf8(path), data = typeof files[path] === 'string' ? utf8(files[path]) : new Uint8Array(files[path]), crc = crc32(data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true); lh.setUint32(14, crc, true);
      lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      locals.push(new Uint8Array(lh.buffer), name, data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
      ch.setUint16(12, dosTime, true); ch.setUint16(14, dosDate, true); ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true);
      ch.setUint16(28, name.length, true); ch.setUint16(30, 0, true); ch.setUint16(32, 0, true); ch.setUint16(34, 0, true); ch.setUint16(36, 0, true);
      ch.setUint32(38, 0, true); ch.setUint32(42, offset, true);
      centrals.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + data.length;
    });
    const cdSize = centrals.reduce(function (n, b) { return n + b.length; }, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, Object.keys(files).length, true); end.setUint16(10, Object.keys(files).length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    const parts = locals.concat(centrals, [new Uint8Array(end.buffer)]);
    const out = new Uint8Array(parts.reduce(function (n, b) { return n + b.length; }, 0));
    let p = 0; parts.forEach(function (b) { out.set(b, p); p += b.length; });
    return out;
  }

  // ───────────────────────── Glosario en criollo ─────────────────────────
  // Cada término: qué es (plain) y qué implica elegirlo o no (implica). `match` son las formas en que aparece en pantalla.
  const GLOSSARY = [
    { id: 'agente', term: 'Agente / subagente', match: ['subagentes?', 'sub-agentes?'],
      plain: 'Un asistente especializado que Claude puede llamar para una tarea puntual. Tiene sus propias instrucciones, permisos y modelo.',
      implica: 'Cuando trabaja como subagente, su respuesta se la pasa a Claude (no directo a vos), y Claude te la resume.' },
    { id: 'principal', term: 'Agente principal / sesión principal', match: ['agente principal', 'asistente principal', 'sesión principal', 'conversación principal'],
      plain: 'La conversación donde estás hablando con Claude. Desde ahí Claude decide si delega en otros agentes.',
      implica: 'Algunas opciones solo aplican si este agente ES la conversación principal (por ejemplo, el primer mensaje automático). La sesión principal también puede pisar algunos ajustes del agente.' },
    { id: 'sesion', term: 'Sesión', match: ['sesión', 'sesiones'],
      plain: 'Una conversación abierta con Claude Code, desde que la abrís hasta que la cerrás.',
      implica: 'Lo que vive "solo en la sesión" se pierde al cerrarla; lo que se guarda en un archivo queda para la próxima.' },
    { id: 'nivel-poder', term: 'Nivel de poder (Podado · Moderado · Superagente)', match: ['niveles? de poder', 'superagentes?'],
      plain: 'Un atajo que fija de una vez qué puede usar el agente: Podado solo mira, Moderado lee y escribe archivos y busca en internet, Superagente puede usar todo.',
      implica: 'Cuanto más poder, más puede hacer solo y más grande es el daño si se equivoca. Un Superagente "sin frenos" ni siquiera te pregunta antes de actuar.' },
    { id: 'claude-code', term: 'Claude Code', match: ['Claude Code'],
      plain: 'La versión de Claude que trabaja sobre tus archivos y tu computadora (desde la terminal, el escritorio o la web). Es donde viven estos agentes.',
      implica: 'Los agentes que armás acá se usan desde Claude Code. En el chat común de claude.ai no aparecen como agentes.' },
    { id: 'herramienta', term: 'Herramienta', match: ['herramientas?'],
      plain: 'Cada acción concreta que el agente puede hacer: leer un archivo, buscar, escribir, ejecutar un comando, entrar a internet…',
      implica: 'Cada herramienta que habilitás es algo más que puede hacer sin que vos lo hagas. Menos herramientas = menos riesgo y más predecible.' },
    { id: 'conector', term: 'Conector (MCP)', match: ['conectores?', 'MCP', 'servidor(?:es)? MCP'],
      plain: 'Un enchufe a otra app (Gmail, Calendar, Drive, Jira, una base de datos…). MCP es el estándar con el que se conectan.',
      implica: 'El agente usa la app con TUS permisos. Si el conector puede enviar o borrar, el agente también, salvo que bloquees esas acciones.' },
    { id: 'skill', term: 'Skill (manual de trabajo)', match: ['skills?', 'manuales? de trabajo', 'manuales precargados'],
      plain: 'Un instructivo guardado para hacer algo bien (por ejemplo, armar un PDF con tu marca). Claude lo lee cuando lo necesita.',
      implica: 'Precargarla hace que el agente ya la sepa al arrancar, pero ocupa memoria de trabajo desde el primer momento.' },
    { id: 'hook', term: 'Hook (control automático)', match: ['hooks?', 'controles automáticos'],
      plain: 'Un pequeño programa que corre solo antes o después de cada acción del agente, por ejemplo para frenar un comando peligroso.',
      implica: 'Es la forma más firme de poner un límite: no depende de que el agente "haga caso". Pero hay que escribirlo bien: un hook mal hecho puede frenar todo.' },
    { id: 'claude-md', term: 'CLAUDE.md (reglas del proyecto)', match: ['CLAUDE\\.md', 'reglas del proyecto', 'archivos de instrucciones del proyecto'],
      plain: 'Un archivo con las reglas y el contexto de un proyecto que Claude lee siempre al arrancar.',
      implica: 'Si el agente lo ignora, ahorra memoria de trabajo pero no conoce las convenciones del proyecto.' },
    { id: 'instrucciones', term: 'Instrucciones (system prompt)', match: ['system prompt', 'instrucciones del agente'],
      plain: 'El texto que le dice al agente quién es, cómo trabaja y cómo responde. Es su "manual de trabajo".',
      implica: 'Es lo que más define su comportamiento. Instrucciones vagas = respuestas vagas.' },
    { id: 'modelo', term: 'Modelo', match: ['modelos?', 'cerebro', 'ID de modelo', 'ID completo'],
      plain: 'El "cerebro" que usa el agente. Haiku es rápido y barato, Sonnet es equilibrado, Opus y Fable razonan mejor.',
      implica: 'Uno más potente piensa mejor pero tarda más y consume más de tu plan. Para tareas mecánicas, uno chico alcanza.' },
    { id: 'esfuerzo', term: 'Esfuerzo', match: ['esfuerzo'],
      plain: 'Cuánto piensa el modelo antes de responder.',
      implica: 'Más esfuerzo mejora lo difícil pero es más lento y más caro. En tareas simples no cambia nada y solo gasta.' },
    { id: 'paso', term: 'Paso (turno)', match: ['pasos', 'turnos?'],
      plain: 'Cada vuelta en la que el agente hace algo: leer un archivo, buscar, escribir, responder.',
      implica: 'Ponerle un límite evita que se quede dando vueltas y gaste de más. Si es muy corto, puede cortar antes de terminar.' },
    { id: 'memoria-trabajo', term: 'Memoria de trabajo (contexto)', match: ['memoria de trabajo', 'contexto', 'tokens?', 'ahorrar espacio', 'sin espacio'],
      plain: 'Todo lo que el agente tiene "en la cabeza" durante una conversación: instrucciones, archivos leídos, lo hablado. Tiene un tamaño máximo.',
      implica: 'Si se llena, el agente resume lo anterior y puede olvidar detalles. Cargarle cosas de más (skills, reglas) le deja menos lugar para el trabajo.' },
    { id: 'compactar', term: 'Resumir la conversación (auto-compactación)', match: ['auto-compactación', 'resume lo hablado', 'resume su conversación'],
      plain: 'Cuando la memoria de trabajo se llena, el agente resume lo anterior para seguir.',
      implica: 'Resumir antes ahorra, pero se pierden detalles más temprano. Casi nunca conviene tocarlo.' },
    { id: 'cache', term: 'Caché', match: ['caché', 'cache'],
      plain: 'Una copia temporal de lo que el agente ya leyó, para no procesarlo de nuevo en cada mensaje.',
      implica: '5 minutos es lo normal. 1 hora conviene si el agente trabaja con pausas largas: guardarla cuesta un poco más, pero se ahorra al retomar.' },
    { id: 'memoria', term: 'Memoria entre conversaciones', match: ['memoria persistente', 'archivos de memoria', 'recordar entre conversaciones', 'recuerda entre conversaciones'],
      plain: 'Notas que el agente guarda en archivos y vuelve a leer la próxima vez.',
      implica: 'Aprende con el uso, pero para eso necesita poder escribir archivos. Si la memoria es "del proyecto", la ve todo el equipo.' },
    { id: 'permisos', term: 'Permisos', match: ['permisos?', 'modo de permisos', 'pide permiso', 'pedir confirmación', 'pide confirmación'],
      plain: 'Qué puede hacer el agente y si te pregunta antes de hacerlo.',
      implica: 'Cuanto más pueda hacer sin preguntar, más rápido trabaja y más daño puede hacer si se equivoca.' },
    { id: 'riesgo', term: 'Nivel de riesgo', match: ['riesgo (?:bajo|medio|alto)', 'riesgos?'],
      plain: 'Bajo: solo mira. Medio: puede cambiar archivos, salir a internet o usar conectores. Alto: puede ejecutar comandos, actuar sin preguntar o hereda todo.',
      implica: 'Para un equipo no técnico, arrancá en bajo y subí solo lo necesario. Lo alto conviene que lo apruebe alguien de TI.' },
    { id: 'copia-aislada', term: 'Copia aislada (worktree)', match: ['copia aislada', 'copia temporal', 'worktree'],
      plain: 'El agente trabaja sobre una copia del proyecto, no sobre tus archivos.',
      implica: 'Tus archivos no se tocan hasta que revises y aceptes. Necesita que el proyecto use git (control de versiones); si no, no funciona.' },
    { id: 'segundo-plano', term: 'Segundo plano', match: ['segundo plano'],
      plain: 'El agente trabaja mientras vos seguís con otra cosa, y avisa al terminar.',
      implica: 'No te frena, pero tampoco lo ves trabajar: si necesita preguntarte algo, puede quedar esperando.' },
    { id: 'comandos', term: 'Terminal / comandos', match: ['terminal', 'comandos?', 'consola'],
      plain: 'La ventana donde se escriben órdenes a la computadora (instalar, borrar, mover, enviar). Bash y PowerShell son dos tipos.',
      implica: 'Es el permiso más poderoso: con comandos se puede hacer casi cualquier cosa, incluido escribir o borrar aunque no tenga "Escribir".' },
    { id: 'plugin', term: 'Plugin', match: ['plugins?'],
      plain: 'Un paquete que junta agentes, skills y conectores para instalarlos todos juntos.',
      implica: 'Por seguridad, dentro de un plugin algunos ajustes del agente (permisos, hooks, conectores propios) no se aplican.' },
    { id: 'organizacion', term: 'Toda la organización', match: ['toda la organización', 'permisos de TI', 'administrador de la empresa'],
      plain: 'El agente lo instala TI y llega a todas las computadoras de la empresa.',
      implica: 'Nadie puede borrarlo ni modificarlo por su cuenta. Ideal para reglas de toda la empresa; requiere que TI lo cargue.' },
    { id: 'proyecto', term: 'Proyecto', match: ['proyectos?'],
      plain: 'La carpeta de trabajo (por ejemplo, un repositorio de código o la carpeta de un cliente) donde abrís Claude Code.',
      implica: 'Lo que se guarda "en el proyecto" lo ve todo el que trabaje en esa carpeta; lo que se guarda "en tu usuario", solo vos.' },
    { id: 'archivo', term: 'Archivo .md del agente', match: ['archivo \\.md', 'frontmatter', 'YAML', '19 campos'],
      plain: 'El agente se guarda en un archivo de texto: arriba van sus ajustes (los "campos") y abajo sus instrucciones.',
      implica: 'Es un archivo común: se puede copiar, versionar, compartir o editar a mano. Si tiene un error de formato, Claude Code lo ignora sin avisar.' },
    { id: 'json', term: 'JSON', match: ['JSON'],
      plain: 'Otro formato de texto para los mismos ajustes, pensado para pasarlos en un comando.',
      implica: 'Solo sirve para probar un agente en una sesión sin guardarlo. Para el uso normal, usá el archivo .md.' },
    { id: 'env', term: 'Variables de entorno', match: ['variables de entorno'],
      plain: 'Datos guardados en la computadora (como claves) que los programas leen sin escribirlos en ningún archivo.',
      implica: 'Así una contraseña no queda escrita en el agente ni se comparte por error con el archivo.' },
    { id: 'heredar', term: 'Heredar', match: ['hereda[rn]?', 'heredad[oa]s?'],
      plain: 'Tomar el valor de la conversación principal en vez de tener uno propio.',
      implica: 'Es cómodo, pero el agente cambia según cómo esté configurada la sesión de cada persona: no es predecible.' },
    { id: 'delegar', term: 'Delegar', match: ['delegar', 'delega'],
      plain: 'Pasarle una tarea a otro agente.',
      implica: 'Un agente que delega puede sumar a otros con más permisos que él: vigilá a quién puede llamar.' },
    { id: 'artefacto', term: 'Artefacto', match: ['artefactos?'],
      plain: 'Una página viva de Claude (un tablero, un documento, una mini app) que queda guardada en tu cuenta y se puede abrir con un link.',
      implica: 'Si un agente lo mantiene, puede cambiarlo cada vez que corre: dejale solo cambiar lo necesario y no pongas datos sensibles en la página.' },
    { id: 'cron', term: 'Programar (cron)', match: ['cron', 'programarlo', 'programada'],
      plain: 'Dejar dicho que algo corra solo a cierta hora o cada cierto tiempo, sin que nadie lo pida.',
      implica: 'Cuando corre solo no hay nadie para aprobar permisos: si necesita uno que pide confirmación, se queda esperando.' },
    { id: 'internet', term: 'Salir a internet', match: ['sale a internet', 'salir a internet', 'sale de la empresa'],
      plain: 'Buscar en la web o abrir páginas.',
      implica: 'Lo que busca sale de la empresa, y lo que lee de una página puede traer instrucciones engañosas. Para datos sensibles, mejor sin internet.' },
    { id: 'notebook', term: 'Notebook (Jupyter)', match: ['notebooks?', 'cuadernos Jupyter'],
      plain: 'Un documento con código y resultados en celdas, muy usado en análisis de datos.',
      implica: 'Solo importa si tu equipo trabaja con notebooks. Si no, dejalo apagado.' },
    { id: 'lsp', term: 'Entender código (LSP)', match: ['LSP'],
      plain: 'Una ayuda para navegar código: dónde se define algo y dónde se usa.',
      implica: 'Solo lee; no cambia nada. Útil para agentes que revisan código.' },
    { id: 'plantilla', term: 'Plantilla', match: ['plantillas?'],
      plain: 'Un agente de ejemplo ya armado para un área, para no arrancar de cero.',
      implica: 'Cargar una reemplaza lo que tenías en pantalla (se puede deshacer). Después ajustala a tu caso.' },
    { id: 'ficha', term: 'Ficha de aprobación', match: ['ficha de aprobación', 'ficha'],
      plain: 'Un resumen en lenguaje simple de qué puede y qué no puede hacer el agente.',
      implica: 'Sirve para que TI, Legal o tu jefe lo aprueben sin leer el archivo técnico.' },
    { id: 'aislado', term: 'Entorno aislado', match: ['entornos aislados', 'entorno aislado'],
      plain: 'Una computadora o espacio de prueba separado, donde un error no afecta nada importante.',
      implica: 'Las opciones "sin controles" solo tienen sentido ahí. En tu computadora de trabajo, no.' },
    { id: 'revisor-auto', term: 'Revisión automática', match: ['revisión automática', 'revisor automático'],
      plain: 'En vez de preguntarte a vos, otro modelo revisa cada acción y la aprueba o la frena.',
      implica: 'Es más ágil que preguntar siempre y más seguro que no preguntar nunca, pero el revisor también se puede equivocar.' },
    { id: 'identificador', term: 'Identificador', match: ['identificador'],
      plain: 'El nombre técnico del agente, sin espacios ni mayúsculas, que usa Claude Code para encontrarlo.',
      implica: 'Si dos agentes tienen el mismo identificador, Claude Code carga solo uno.' },
  ];

  // ───────────────────────── Firma en el chat (carita ASCII + nombre) ─────────────────────────
  // No es un campo del frontmatter: va como bloque marcado al final del cuerpo, así sobrevive a cualquier destino.
  const SIG_START = '<!-- firma:inicio -->';
  const SIG_END = '<!-- firma:fin -->';
  const SIG_MAX_LINES = 2;
  const SIG_MAX_WIDTH = 24;
  const FACE_PRESETS = [
    // Clásicas
    { id: 'smile', group: 'Clásicas', label: 'Sonrisa', face: ':)' },
    { id: 'wink', group: 'Clásicas', label: 'Guiño', face: ';)' },
    { id: 'grin', group: 'Clásicas', label: 'Risa', face: ':D' },
    { id: 'happy', group: 'Clásicas', label: 'Feliz', face: '^_^' },
    { id: 'kawaii', group: 'Clásicas', label: 'Simpático', face: '(•‿•)' },
    { id: 'smug', group: 'Clásicas', label: 'Pícaro', face: '(¬‿¬)' },
    { id: 'look', group: 'Clásicas', label: 'Mirada seria', face: '(ಠ_ಠ)' },
    { id: 'shrug', group: 'Clásicas', label: 'Ni idea', face: '¯\\_(ツ)_/¯' },
    // Con onda
    { id: 'cool', group: 'Con onda', label: 'Canchero', face: '(⌐■_■)' },
    { id: 'deal', group: 'Con onda', label: 'Se pone los lentes', face: '(•_•)>⌐■-■' },
    { id: 'yay', group: 'Con onda', label: 'Festejo', face: '\\(^o^)/' },
    { id: 'magic', group: 'Con onda', label: 'Magia', face: '(ノ◕ヮ◕)ノ*:･ﾟ✧' },
    { id: 'strong', group: 'Con onda', label: 'Fuerza', face: 'ᕦ(ò_ó)ᕤ' },
    { id: 'point', group: 'Con onda', label: 'Te señala', face: '(☞ﾟヮﾟ)☞' },
    { id: 'flip', group: 'Con onda', label: 'Da vuelta la mesa', face: '(╯°□°)╯︵ ┻━┻' },
    { id: 'mate', group: 'Con onda', label: 'Con mate', face: '(•‿•)🧉' },
    { id: 'coffee', group: 'Con onda', label: 'Con café', face: '(•‿•)c[_]' },
    { id: 'flower', group: 'Con onda', label: 'Con flor', face: '(◕‿◕✿)' },
    // Animales
    { id: 'bear', group: 'Animales', label: 'Osito', face: 'ʕ•ᴥ•ʔ' },
    { id: 'kitty', group: 'Animales', label: 'Gatito', face: '(=^･ω･^=)' },
    { id: 'cat', group: 'Animales', label: 'Gato', face: ' /\\_/\\\n( o.o )' },
    { id: 'bunny', group: 'Animales', label: 'Conejo', face: '(\\_/)\n(•.•)' },
    { id: 'owl', group: 'Animales', label: 'Búho', face: ' ,___,\n (O,O)' },
    { id: 'frog', group: 'Animales', label: 'Rana', face: ' @..@\n(----)' },
    { id: 'pig', group: 'Animales', label: 'Chanchito', face: '^(oo)^' },
    { id: 'fish', group: 'Animales', label: 'Pez', face: '><(((º>' },
    { id: 'bat', group: 'Animales', label: 'Murciélago', face: '/|\\ ^._.^ /|\\' },
    // Robots y tech
    { id: 'robot', group: 'Robots y tech', label: 'Robot', face: '[o_o]' },
    { id: 'bot2', group: 'Robots y tech', label: 'Robot con antena', face: '  _|_\n [°_°]' },
    { id: 'dj', group: 'Robots y tech', label: 'Con auriculares', face: 'd[-_-]b' },
    { id: 'shades', group: 'Robots y tech', label: 'Robot canchero', face: '[■_■]' },
    { id: 'gun', group: 'Robots y tech', label: 'Apuntando', face: '[¬º-°]¬' },
    { id: 'screen', group: 'Robots y tech', label: 'Monitor', face: ' .---.\n |o_o|' },
    { id: 'alien', group: 'Robots y tech', label: 'Alien', face: ' _/\\_\n(◕‿◕)' },
    { id: 'ghost', group: 'Robots y tech', label: 'Fantasma', face: ' .-.\n(o o)' },
    // Con sombrero
    { id: 'king', group: 'Con sombrero', label: 'Rey', face: '  ♔\n(•‿•)' },
    { id: 'wizard', group: 'Con sombrero', label: 'Mago', face: '  /\\\n (•_•)' },
    { id: 'party', group: 'Con sombrero', label: 'De fiesta', face: '  *\n (^▽^)' },
    { id: 'chef', group: 'Con sombrero', label: 'Chef', face: ' (___)\n (•‿•)' },
    { id: 'cowboy', group: 'Con sombrero', label: 'Vaquero', face: ' _|‾|_\n (•_•)' },
    { id: 'grad', group: 'Con sombrero', label: 'Graduado', face: ' _[]_\n (•‿•)' },
  ];
  // La carita ASCII sale del MISMO modelo que la pixelada del estudio (faceModel + misma semilla):
  // sombrero = modelo, ojos = esfuerzo, boca = modo de permisos, orejas = variante, ancho de cabeza = modelo.
  function hashStr(str) { let x = 2166136261; for (let i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
  function rng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function faceSeed(name, variant) { return hashStr(name || 'agente') + (variant || 0) * 7919; }
  const ASCII_EYES = { low: ['-', '-'], medium: ['•', '•'], high: ['o', 'o'], xhigh: ['ò', 'ó'], max: ['◉', '◉'] };
  const ASCII_MOUTH = { unset: '_', 'default': '_', acceptEdits: '‿', auto: '▽', dontAsk: 'ω', bypassPermissions: '∀', plan: 'o' };
  const ASCII_HAT = { haiku: '\\|/', sonnet: '.-o-.', opus: 'VVV', fable: '_/*\\_', inherit: "''", unset: "''" };
  const ASCII_PAD = { haiku: '', sonnet: ' ', opus: ' ', fable: ' ', inherit: ' ', unset: ' ' };
  // Aspecto (solo estética, no va al YAML): bichito, sombrero y lentes. Se guarda en la firma para poder recuperarlo.
  const CREATURES = ['cara', 'calamar', 'cangrejo', 'pulpo'];
  const HATS = ['auto', 'ninguno', 'gorra', 'galera', 'corona', 'mago', 'chef'];
  const GLASSES = ['ninguno', 'redondos', 'sol', 'nerd'];
  const LOOK_DEFAULT = { creature: 'cara', hat: 'auto', glasses: 'ninguno' };
  const ASCII_HAT_PICK = { gorra: 'c==', galera: '_█_', corona: 'VVV', mago: '_/*\\_', chef: '(__)' };
  const ASCII_GLASS = { redondos: 'ʘ', sol: '■', nerd: '□' };
  function normLook(look) {
    look = look || {};
    return { creature: CREATURES.indexOf(look.creature) !== -1 ? look.creature : 'cara',
      hat: HATS.indexOf(look.hat) !== -1 ? look.hat : 'auto',
      glasses: GLASSES.indexOf(look.glasses) !== -1 ? look.glasses : 'ninguno' };
  }
  /** Carita ASCII equivalente a la pixelada. opts: { lines: 1|2, variant: n, look: {creature, hat, glasses} }. */
  function asciiFace(fm, opts) {
    fm = fm || {}; opts = opts || {};
    const look = normLook(opts.look);
    const m = faceModel(fm);
    const rand = rng(faceSeed(fm.name, opts.variant));
    const ear = Math.floor(rand() * 3);
    const blush = rand() < 0.5;
    const eff = m.effort === 'unset' ? 'medium' : m.effort;
    let eyes = ASCII_EYES[eff] || ASCII_EYES.medium;
    if (ASCII_GLASS[look.glasses]) eyes = [ASCII_GLASS[look.glasses], ASCII_GLASS[look.glasses]];
    const mouth = ASCII_MOUTH[m.mode] || ASCII_MOUTH.unset;
    const pad = ASCII_PAD[m.model] !== undefined ? ASCII_PAD[m.model] : ' ';
    const cheek = blush && pad ? '˶' : pad;
    const inner = cheek + eyes[0] + mouth + eyes[1] + cheek;
    let head;
    if (look.creature === 'calamar') head = '(' + inner + ')ʃʃ';
    else if (look.creature === 'cangrejo') head = '(\\/)(' + inner + ')(\\/)';
    else if (look.creature === 'pulpo') head = '~(' + inner + ')~';
    else head = ear === 1 ? 'ʕ' + inner + 'ʔ' : (ear === 2 ? 'd(' + inner + ')b' : '(' + inner + ')');
    if (opts.lines === 1) return head;
    let hat;
    if (look.hat === 'auto') hat = ASCII_HAT[m.model] || ASCII_HAT.unset;
    else hat = ASCII_HAT_PICK[look.hat] || '';
    if (!hat && look.creature === 'calamar') hat = '/\\';
    if (!hat) return head;
    // centrar el sombrero sobre la cabeza (sin contar tentáculos ni pinzas)
    const headStart = look.creature === 'cangrejo' ? 4 : (look.creature === 'pulpo' ? 1 : 0);
    const headW = Array.from(inner).length + 2, hw = Array.from(hat).length;
    return ' '.repeat(Math.max(0, headStart + Math.floor((headW - hw) / 2))) + hat + '\n' + head;
  }
  function autoFace(fm) { return asciiFace(fm, { lines: 2 }); }
  /** Deja la carita en 1 línea (la última, la de la cara) o en 2. */
  function faceLines(face, lines) {
    const c = cleanFace(face);
    return lines === 1 ? c.split('\n').pop() : c;
  }
  /** Si la carita es la del constructor, devuelve { lines, variant }; si no, null. */
  function matchAsciiFace(fm, face, maxVariant, look) {
    const c = cleanFace(face);
    for (let v = 0; v <= (maxVariant || 30); v++) {
      for (const n of [1, 2]) if (cleanFace(asciiFace(fm, { lines: n, variant: v, look: look })) === c) return { lines: n, variant: v };
    }
    return null;
  }
  /** Normaliza la carita: sin backticks, sin espacios al final, máximo 2 líneas no vacías. */
  function cleanFace(face) {
    const lines = String(face || '').replace(/`/g, "'").replace(/\r/g, '').split('\n').map(function (l) { return l.replace(/\s+$/, ''); });
    while (lines.length && !lines[0].trim()) lines.shift();
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    return lines.slice(0, SIG_MAX_LINES).join('\n');
  }
  function faceIssues(face) {
    const raw = String(face || '').replace(/\r/g, '').split('\n').filter(function (l) { return l.trim(); });
    const out = [];
    if (!raw.length) out.push('La carita está vacía.');
    if (raw.length > SIG_MAX_LINES) out.push('Máximo ' + SIG_MAX_LINES + ' líneas: se usan solo las primeras.');
    if (raw.some(function (l) { return Array.from(l).length > SIG_MAX_WIDTH; })) out.push('Alguna línea pasa los ' + SIG_MAX_WIDTH + ' caracteres: en el celular se puede cortar.');
    if (/`/.test(String(face || ''))) out.push('Los backticks (`) se cambian por comillas simples para no romper el formato.');
    return out;
  }
  // Estilo de la firma: negrita (solo 1 línea; en un bloque de código no se aplica) y emoji del color del agente.
  const COLOR_EMOJI = { red: '🔴', blue: '🔵', green: '🟢', yellow: '🟡', purple: '🟣', orange: '🟠', pink: '🩷', cyan: '🩵' };
  const EMOJI_PAD = '   '; // un emoji ocupa ~2 columnas + el espacio: así el sombrero sigue centrado
  /** La firma tal como aparece en el chat. opts: { bold, emoji } (emoji = el emoji ya resuelto, o vacío). */
  function signatureText(face, name, opts) {
    opts = opts || {};
    const lines = cleanFace(face).split('\n');
    const last = lines.length - 1;
    lines[last] += ' - ' + (name || 'agente');
    if (opts.emoji) {
      lines[last] = opts.emoji + ' ' + lines[last];
      for (let i = 0; i < last; i++) lines[i] = EMOJI_PAD + lines[i];
    }
    if (opts.bold && lines.length === 1) lines[0] = '**' + lines[0] + '**';
    return lines.join('\n');
  }
  function signatureBlock(face, name, opts) {
    const sig = signatureText(face, name, opts);
    const two = sig.indexOf('\n') !== -1;
    const how = two
      ? 'Empezá SIEMPRE cada respuesta con esta firma, copiada tal cual dentro de un bloque de código de tipo text (así no se desarman los espacios), y seguí con tu respuesta debajo:'
      : 'Empezá SIEMPRE cada respuesta con esta línea, copiada tal cual como texto común (sin comillas ni bloque de código' + (/^\*\*/.test(sig) ? ', con la negrita' : '') + '), y dejá una línea en blanco antes de seguir:';
    const lk = opts && opts.look ? normLook(opts.look) : null;
    return [SIG_START + (lk ? '\n<!-- carita: ' + lk.creature + ' ' + lk.hat + ' ' + lk.glasses + ' -->' : ''), '## Firma', how, '', two ? '```text\n' + sig + '\n```' : sig, '',
      'Si trabajás como subagente, poné la firma igual al inicio de tu informe final.', SIG_END].join('\n');
  }
  /** Separa el bloque de firma del cuerpo. Devuelve { body, face, bold, emoji } (face = null si no hay firma). */
  function extractSignature(body) {
    const text = String(body || '');
    const a = text.indexOf(SIG_START), b = text.indexOf(SIG_END);
    if (a === -1 || b === -1 || b < a) return { body: text, face: null, bold: false, emoji: false, look: null };
    const inner = text.slice(a + SIG_START.length, b);
    const lm = inner.match(/<!-- carita: (\S+) (\S+) (\S+) -->/);
    const look = lm ? normLook({ creature: lm[1], hat: lm[2], glasses: lm[3] }) : null;
    let sig;
    const fence = inner.match(/```text\n([\s\S]*?)\n```/);
    if (fence) sig = fence[1];
    else {
      const ls = inner.split('\n').map(function (l) { return l.replace(/\s+$/, ''); });
      const i = ls.findIndex(function (l) { return /^Empezá SIEMPRE/.test(l); });
      sig = (i !== -1 ? ls.slice(i + 1) : ls).filter(function (l) { return l.trim(); })[0] || '';
    }
    let bold = false, emoji = false;
    const bm = sig.match(/^\*\*([\s\S]*)\*\*$/);
    if (bm && sig.indexOf('\n') === -1) { bold = true; sig = bm[1]; }
    const lines = sig.split('\n');
    const last = lines.length - 1;
    Object.keys(COLOR_EMOJI).some(function (c) {
      const pre = COLOR_EMOJI[c] + ' ';
      if (lines[last].indexOf(pre) !== 0) return false;
      emoji = true; lines[last] = lines[last].slice(pre.length);
      for (let i = 0; i < last; i++) if (lines[i].indexOf(EMOJI_PAD) === 0) lines[i] = lines[i].slice(EMOJI_PAD.length);
      return true;
    });
    lines[last] = lines[last].replace(/ - [^\n]*$/, '');
    const rest = (text.slice(0, a).replace(/\s+$/, '') + '\n' + text.slice(b + SIG_END.length).replace(/^\s+/, '')).replace(/^\n+|\s+$/g, '');
    return { body: rest ? rest + '\n' : '', face: cleanFace(lines.join('\n')), bold: bold, emoji: emoji, look: look };
  }
  /** Cuerpo final: el cuerpo sin firma + el bloque de firma (si face no es null). opts: { bold, emoji }. */
  function withSignature(body, face, name, opts) {
    const base = extractSignature(body).body.replace(/\s+$/, '');
    if (face === null || face === undefined || !cleanFace(face)) return base ? base + '\n' : '';
    return (base ? base + '\n\n' : '') + signatureBlock(face, name, opts) + '\n';
  }

  /* ═════════ Secciones que arma la Fábrica dentro de las instrucciones (equipo, artefacto) ═════════ */
  // Van entre marcas, como la firma: la Fábrica las puede volver a leer al importar el agente y el resto del texto no se toca.
  // El texto es para el modelo; el comentario "datos" es para volver a cargar los controles.
  function blockMarks(id) { return ['<!-- ' + id + ':inicio -->', '<!-- ' + id + ':fin -->']; }
  function jsonComment(id, data) {
    return '<!-- ' + id + ':datos ' + JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e') + ' -->';
  }
  function extractBlock(body, id) {
    const text = String(body || ''), m = blockMarks(id);
    const a = text.indexOf(m[0]), b = text.indexOf(m[1]);
    if (a === -1 || b === -1 || b < a) return { body: text, found: false, text: '', data: null };
    const inner = text.slice(a + m[0].length, b);
    let data = null;
    const dm = new RegExp('<!-- ' + id + ':datos (.*?) -->').exec(inner);
    if (dm) { try { data = JSON.parse(dm[1]); } catch (e) { data = null; } }
    const rest = (text.slice(0, a).replace(/\s+$/, '') + '\n' + text.slice(b + m[1].length).replace(/^\s+/, '')).replace(/^\n+|\s+$/g, '');
    return { body: rest ? rest + '\n' : '', found: true, text: inner.replace(dm ? dm[0] : '', '').trim(), data: data };
  }
  /** Agrega (o reemplaza) el bloque al final de las instrucciones. Sin texto, lo saca. */
  function withBlock(body, id, text, data) {
    const base = extractBlock(body, id).body.replace(/\s+$/, '');
    if (!text) return base ? base + '\n' : '';
    const m = blockMarks(id);
    return (base ? base + '\n\n' : '') + [m[0], text.trim(), jsonComment(id, data || {}), m[1]].join('\n') + '\n';
  }

  /* ── Trabajo en equipo: delegar a otros agentes y pasarles el resultado ── */
  function emptyTeam() { return { delegate: [], report: '', reportWhat: '' }; }
  function cleanTeam(t) {
    t = t || {};
    const seen = {};
    const delegate = (Array.isArray(t.delegate) ? t.delegate : []).map(function (d) {
      return typeof d === 'string' ? { name: d, when: '' } : { name: String(d && d.name || '').trim(), when: String(d && d.when || '').replace(/\s+/g, ' ').trim() };
    }).filter(function (d) { if (!d.name || seen[d.name]) return false; seen[d.name] = true; return true; });
    return { delegate: delegate, report: String(t.report || '').trim(), reportWhat: String(t.reportWhat || '').replace(/\s+/g, ' ').trim() };
  }
  function teamActive(t) { t = cleanTeam(t); return t.delegate.length > 0 || !!t.report; }
  function teamBlockText(team) {
    const t = cleanTeam(team);
    if (!teamActive(t)) return '';
    const out = ['## Trabajo en equipo'];
    if (t.delegate.length) {
      out.push('Podés pasarle trabajo a estos agentes con la herramienta Agent (indicá su nombre como tipo de agente):');
      t.delegate.forEach(function (d) { out.push('- `' + d.name + '`' + (d.when ? ': ' + d.when : '')); });
      out.push('Delegá solo lo que ellos hacen mejor y pasales únicamente los datos que necesitan. Revisá lo que te devuelven antes de darlo por bueno.');
    }
    if (t.report) {
      out.push((t.delegate.length ? '\n' : '') + 'Al terminar tu tarea, pasale tu resultado a `' + t.report + '` (delegándole con la herramienta Agent). ' +
        'Entregale ' + (t.reportWhat || 'tu resultado completo y lo que quedó pendiente') + '. Después contale a quien te llamó que lo hiciste y qué le pasaste.');
    }
    return out.join('\n');
  }
  /** Agrega el bloque de equipo a las instrucciones (o lo saca si no hay nada). */
  function withTeam(body, team) { const t = cleanTeam(team); return withBlock(body, 'equipo', teamBlockText(t), t); }
  function extractTeam(body) {
    const ex = extractBlock(body, 'equipo');
    return { body: ex.body, team: ex.found && ex.data ? cleanTeam(ex.data) : null };
  }
  /** Ajusta la lista de herramientas: con equipo hace falta Agent, y Agent(a, b) limita a quién (solo rige si corre como asistente principal). */
  function applyTeamTools(list, team) {
    const t = cleanTeam(team), tools = (list || []).slice();
    if (!teamActive(t)) return tools;
    const isAgent = function (x) { return x === 'Agent' || /^Agent\(/.test(x); };
    const token = t.delegate.length ? 'Agent(' + t.delegate.map(function (d) { return d.name; }).join(', ') + ')' : 'Agent';
    const i = tools.findIndex(isAgent);
    const rest = tools.filter(function (x) { return !isAgent(x); });
    if (i === -1) rest.push(token); else rest.splice(Math.min(i, rest.length), 0, token);
    return rest;
  }
  /** Al importar: saca los Agent(a, b) de la lista y devuelve los nombres. */
  function splitTeamTools(list) {
    const names = [], rest = [];
    (list || []).forEach(function (x) {
      const m = /^Agent\(([^)]*)\)$/.exec(x);
      if (m) m[1].split(',').map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (n) { names.push(n); });
      else rest.push(x);
    });
    return { tools: rest, delegate: names };
  }

  /* ── Artefacto que el agente mantiene actualizado ── */
  const ARTIFACT_PREFIX = 'mcp__claude-artifacts__';
  const ARTIFACT_MODES = {
    edit: { label: 'Cambia solo lo que hace falta', what: 'Lee la página y le cambia los pedazos que corresponden. Es lo más seguro: el resto queda como estaba.', tools: ['get_artifact', 'read_artifact', 'edit_version'] },
    replace: { label: 'La reescribe entera', what: 'Arma la página completa de nuevo cada vez. Sirve para tableros que se regeneran, pero pisa cualquier retoque a mano.', tools: ['get_artifact', 'read_artifact', 'publish_version'] },
  };
  function artifactTools(art) {
    const m = ARTIFACT_MODES[art && art.mode] || ARTIFACT_MODES.edit;
    return m.tools.map(function (n) { return ARTIFACT_PREFIX + n; });
  }
  function allArtifactTools() {
    const seen = {};
    Object.keys(ARTIFACT_MODES).forEach(function (k) { ARTIFACT_MODES[k].tools.forEach(function (n) { seen[ARTIFACT_PREFIX + n] = true; }); });
    return Object.keys(seen);
  }
  /** Saca el identificador del artefacto de un link de claude.ai o de un UUID suelto. */
  function artifactSlug(link) {
    const m = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.exec(String(link || ''));
    return m ? m[0].toLowerCase() : '';
  }
  function emptyArtifact() { return { link: '', what: '', mode: 'edit' }; }
  function cleanArtifact(a) {
    a = a || {};
    return { link: String(a.link || '').trim(), what: String(a.what || '').replace(/\s+/g, ' ').trim(), mode: ARTIFACT_MODES[a.mode] ? a.mode : 'edit' };
  }
  function artifactActive(a) { return !!cleanArtifact(a).link; }
  function artifactBlockText(art) {
    const a = cleanArtifact(art);
    if (!a.link) return '';
    const slug = artifactSlug(a.link), P = ARTIFACT_PREFIX;
    const out = ['## Artefacto que mantenés',
      'Tenés a tu cargo una página viva: el artefacto ' + (slug ? '`' + slug + '`' : a.link) + (slug && /^https?:/.test(a.link) ? ' (' + a.link + ')' : '') + '. ' +
        'Cuando termines tu tarea (o cuando te lo pidan), actualizalo con lo nuevo.'];
    if (a.what) out.push('Qué va ahí: ' + a.what);
    if (a.mode === 'replace') {
      out.push('Cómo: 1) `' + P + 'get_artifact` para ver la versión actual; 2) `' + P + 'read_artifact` para leer cómo está; 3) armá la página completa con lo nuevo y publicala con `' + P + 'publish_version`, indicando la versión que leíste (`base_version`).');
    } else {
      out.push('Cómo: 1) `' + P + 'get_artifact` para ver la versión actual; 2) `' + P + 'read_artifact` para leer cómo está; 3) cambiá solo los pedazos que corresponden con `' + P + 'edit_version`, indicando la versión que leíste (`base_version`). No reescribas lo que no cambió.');
    }
    out.push('Si dice que la versión cambió, volvé a leerla y reintentá. No pongas claves, contraseñas ni datos personales en la página, y avisá en tu respuesta qué actualizaste.');
    return out.join('\n');
  }
  function withArtifact(body, art) { const a = cleanArtifact(art); return withBlock(body, 'artefacto', artifactBlockText(a), a); }
  function extractArtifact(body) {
    const ex = extractBlock(body, 'artefacto');
    return { body: ex.body, artifact: ex.found && ex.data ? cleanArtifact(ex.data) : null };
  }
  /** Suma las herramientas del artefacto a la lista (si la lista es explícita). Sin duplicar. */
  function applyArtifactTools(list, art) {
    const tools = (list || []).slice();
    if (!artifactActive(art)) return tools;
    artifactTools(art).forEach(function (n) { if (tools.indexOf(n) === -1) tools.push(n); });
    return tools;
  }

  /* ── Programarlo: despertar al agente a una hora ── */
  const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const SCHEDULE_FREQS = [
    { id: 'daily', label: 'Todos los días' },
    { id: 'weekdays', label: 'De lunes a viernes' },
    { id: 'weekly', label: 'Un día por semana' },
    { id: 'hours', label: 'Cada tantas horas' },
    { id: 'once', label: 'Una sola vez' },
  ];
  function emptySchedule() { return { on: false, freq: 'weekdays', time: '09:00', day: 1, every: 6, date: '' }; }
  function cleanSchedule(s) {
    s = Object.assign(emptySchedule(), s || {});
    s.freq = SCHEDULE_FREQS.some(function (f) { return f.id === s.freq; }) ? s.freq : 'weekdays';
    s.time = /^([01]?\d|2[0-3]):[0-5]\d$/.test(s.time) ? s.time.replace(/^(\d):/, '0$1:') : '09:00';
    s.day = Math.min(6, Math.max(0, Number(s.day) || 0));
    s.every = Math.min(23, Math.max(1, Math.round(Number(s.every)) || 6));
    s.date = /^\d{4}-\d{2}-\d{2}$/.test(s.date || '') ? s.date : '';
    return s;
  }
  /** Cron de 5 campos en hora local; null para "una sola vez" (no existe en cron). */
  function scheduleCron(sched) {
    const s = cleanSchedule(sched), p = s.time.split(':'), mm = Number(p[1]), hh = Number(p[0]);
    if (s.freq === 'daily') return mm + ' ' + hh + ' * * *';
    if (s.freq === 'weekdays') return mm + ' ' + hh + ' * * 1-5';
    if (s.freq === 'weekly') return mm + ' ' + hh + ' * * ' + s.day;
    if (s.freq === 'hours') return mm + ' */' + s.every + ' * * *';
    return null;
  }
  /** "Una sola vez": fecha y hora con la diferencia horaria de quien lo configura (offsetMin = minutos al este de UTC). */
  function scheduleFireAt(sched, offsetMin) {
    const s = cleanSchedule(sched);
    if (s.freq !== 'once' || !s.date) return null;
    const off = Number(offsetMin) || 0, a = Math.abs(off);
    const pad = function (n) { return (n < 10 ? '0' : '') + n; };
    return s.date + 'T' + s.time + ':00' + (off < 0 ? '-' : '+') + pad(Math.floor(a / 60)) + ':' + pad(a % 60);
  }
  function scheduleText(sched) {
    const s = cleanSchedule(sched);
    if (s.freq === 'daily') return 'todos los días a las ' + s.time;
    if (s.freq === 'weekdays') return 'de lunes a viernes a las ' + s.time;
    if (s.freq === 'weekly') return 'los ' + WEEKDAYS[s.day] + ' a las ' + s.time;
    if (s.freq === 'hours') return 'cada ' + s.every + (s.every === 1 ? ' hora' : ' horas') + ' (en el minuto ' + s.time.split(':')[1] + ')';
    return s.date ? 'una sola vez el ' + s.date + ' a las ' + s.time : 'una sola vez (falta elegir la fecha)';
  }
  function shq(s) { return "'" + String(s).replace(/'/g, "'\\''") + "'"; }
  /**
   * Todo lo que hace falta para programar al agente, listo para copiar.
   * opts: { agentRef, prompt, permissionMode, tzOffsetMin }
   */
  function scheduleOutputs(sched, opts) {
    opts = opts || {};
    const s = cleanSchedule(sched), ref = opts.agentRef || 'agente';
    const prompt = String(opts.prompt || '').replace(/\s+/g, ' ').trim() || 'Hacé tu trabajo habitual y contame el resultado.';
    const cron = scheduleCron(s), fireAt = scheduleFireAt(s, opts.tzOffsetMin);
    const when = scheduleText(s), issues = [], warnings = [];
    if (s.freq === 'once' && !s.date) issues.push('Elegí la fecha.');
    if (/^[a-z0-9-]+$/.test(String(ref).split(':').pop()) === false) issues.push('Falta el nombre del agente.');
    const mode = opts.permissionMode || '';
    if (!mode || mode === 'default' || mode === 'plan') warnings.push('Cuando corre solo no hay nadie para aprobar permisos: si necesita algo que pide confirmación, se queda esperando. Dale permisos puntuales en "Qué puede y qué no puede tocar" o elegí cómo pide permiso.');
    if (mode === 'bypassPermissions' || mode === 'auto' || mode === 'acceptEdits') warnings.push('Va a actuar sin nadie mirando (' + mode + '). Revisá bien qué puede tocar antes de programarlo.');
    const taskId = String(ref).split(':').pop().replace(/[^a-z0-9-]/g, '-') + '-programado';
    const app = ['Programá una tarea en la app de Claude con estos datos:',
      '- Nombre: ' + taskId,
      '- Cuándo: ' + (cron ? 'cron `' + cron + '` (hora local), es decir ' + when : (fireAt ? 'una sola vez, `fireAt` ' + fireAt : when)),
      '- Qué hace (la tarea arranca de cero, por eso va completa): «Usá el agente `' + ref + '` (herramienta Agent, como tipo de agente) para lo siguiente: ' + prompt + ' Mostrame lo que te devuelva.»',
      '', 'Recordá avisarme que corre mientras la app esté abierta y la compu prendida; si estaba cerrada, corre al abrirla.'].join('\n');
    const cloud = ['/schedule ' + (cron ? when : (fireAt ? 'una sola vez el ' + s.date + ' a las ' + s.time : when)) + ': usá el agente `' + ref + '` (herramienta Agent) para: ' + prompt,
      '', 'Una rutina en la nube corre en los servidores de Anthropic, aunque tu compu esté apagada, pero no ve tu carpeta ~/.claude: el agente tiene que estar en el repositorio (.claude/agents) o venir en un plugin de tu cuenta, y los conectores tienen que estar habilitados en la nube.'].join('\n');
    const cmd = 'claude -p --agent ' + shq(ref) + ' ' + shq(prompt);
    const log = '"$HOME/' + String(ref).split(':').pop() + '.log"';
    const crontab = cron ? cron + ' cd <carpeta del proyecto> && ' + cmd + ' >> ' + log + ' 2>&1' : null;
    return { cron: cron, fireAt: fireAt, when: when, issues: issues, warnings: warnings, taskId: taskId, app: app, cloud: cloud, command: cmd, crontab: crontab };
  }

  /* ── Dónde guardarlo (el desplegable de "Guardar agente") ── */
  const SAVE_TARGETS = [
    { id: 'local', emoji: '💻', label: 'Claude Code en esta computadora',
      what: 'Guarda el archivo del agente en una carpeta de esta compu (la tuya o la de un proyecto).',
      pros: 'Lo editás en su lugar desde "Mis agentes", con copia de seguridad. Todos los ajustes se aplican (conectores propios, modo de permisos, primer mensaje).',
      limits: 'Vive solo en esta compu: no lo ves desde Cowork ni desde otra máquina ni en sesiones remotas.' },
    { id: 'cowork', emoji: '☁️', label: 'Cowork, como plugin (para usarlo en remoto)',
      what: 'Lo empaqueta como plugin y lo instalás en tu cuenta: queda sincronizado.',
      pros: 'Lo tenés en Cowork, en tus otras computadoras y en sesiones remotas, sin copiar archivos. Se actualiza reinstalando el plugin.',
      limits: 'Dentro de un plugin no se aplican: modo de permisos, controles automáticos (hooks), conectores definidos a mano y primer mensaje automático.' },
    { id: 'other', emoji: '🧰', label: 'Otras formas',
      what: 'Solo para esta sesión (--agents), para una carpeta de proyecto concreta o para toda la organización.',
      pros: 'Útil para probar sin guardar nada, o para compartir con un equipo por el repositorio.',
      limits: 'Cada una tiene su propio alcance: mirá la ruta que te muestro antes de crearlo.' },
  ];

  return {
    DOCS: DOCS,
    COLORS: COLORS,
    MODEL_ALIASES: MODEL_ALIASES,
    PERMISSION_MODES: PERMISSION_MODES,
    EFFORTS: EFFORTS,
    MEMORY_SCOPES: MEMORY_SCOPES,
    ISOLATIONS: ISOLATIONS,
    HOOK_EVENTS: HOOK_EVENTS,
    MCP_TYPES: MCP_TYPES,
    CACHE_TTLS: CACHE_TTLS,
    SCOPES: SCOPES,
    FIELD_ORDER: FIELD_ORDER,
    FIELDS: FIELDS,
    TOOLS: TOOLS,
    SLOT_ORDER: SLOT_ORDER,
    PRESETS: PRESETS,
    BODY_SKELETON: BODY_SKELETON,
    parseToolList: parseToolList,
    toolBase: toolBase,
    toolCategory: toolCategory,
    parseYaml: parseYaml,
    emitFrontmatter: emitFrontmatter,
    emitAgentFile: emitAgentFile,
    parseAgentFile: parseAgentFile,
    validate: validate,
    validateAgentFile: validateAgentFile,
    sortDiagnostics: sortDiagnostics,
    toCliJson: toCliJson,
    agentPath: agentPath,
    faceModel: faceModel,
    FACE_PRESETS: FACE_PRESETS,
    SIG_MAX_LINES: SIG_MAX_LINES,
    SIG_MAX_WIDTH: SIG_MAX_WIDTH,
    autoFace: autoFace,
    asciiFace: asciiFace,
    CREATURES: CREATURES,
    HATS: HATS,
    GLASSES: GLASSES,
    LOOK_DEFAULT: LOOK_DEFAULT,
    normLook: normLook,
    faceLines: faceLines,
    matchAsciiFace: matchAsciiFace,
    faceSeed: faceSeed,
    cleanFace: cleanFace,
    faceIssues: faceIssues,
    signatureText: signatureText,
    signatureBlock: signatureBlock,
    extractSignature: extractSignature,
    withSignature: withSignature,
    extractBlock: extractBlock, withBlock: withBlock,
    emptyTeam: emptyTeam, cleanTeam: cleanTeam, teamActive: teamActive, teamBlockText: teamBlockText, withTeam: withTeam, extractTeam: extractTeam,
    applyTeamTools: applyTeamTools, splitTeamTools: splitTeamTools,
    ARTIFACT_PREFIX: ARTIFACT_PREFIX, ARTIFACT_MODES: ARTIFACT_MODES, artifactTools: artifactTools, allArtifactTools: allArtifactTools, artifactSlug: artifactSlug,
    emptyArtifact: emptyArtifact, cleanArtifact: cleanArtifact, artifactActive: artifactActive, artifactBlockText: artifactBlockText,
    withArtifact: withArtifact, extractArtifact: extractArtifact, applyArtifactTools: applyArtifactTools,
    WEEKDAYS: WEEKDAYS, SCHEDULE_FREQS: SCHEDULE_FREQS, emptySchedule: emptySchedule, cleanSchedule: cleanSchedule,
    scheduleCron: scheduleCron, scheduleFireAt: scheduleFireAt, scheduleText: scheduleText, scheduleOutputs: scheduleOutputs,
    SAVE_TARGETS: SAVE_TARGETS,
    COLOR_EMOJI: COLOR_EMOJI,
    GLOSSARY: GLOSSARY,
    PLUGIN_IGNORED: PLUGIN_IGNORED,
    describePrompt: describePrompt,
    configFromDescription: configFromDescription,
    pluginNameIssues: pluginNameIssues,
    principalCommand: principalCommand,
    COMMAND_NAME: COMMAND_NAME, COMMAND_FILE: COMMAND_FILE, LEGACY_COMMAND_FILES: LEGACY_COMMAND_FILES,
    pluginFiles: pluginFiles,
    refinePrompt: refinePrompt, commentParts: commentParts,
    coworkInstallPrompt: coworkInstallPrompt,
    pluginUpdatePrompt: pluginUpdatePrompt,
    zipFiles: zipFiles,
    suggest: suggest,
    PLAIN: PLAIN,
    TOOL_GROUPS: TOOL_GROUPS,
    TOOL_PLAIN: TOOL_PLAIN,
    SCOPE_PLAIN: SCOPE_PLAIN,
    MODEL_PLAIN: MODEL_PLAIN,
    MODE_PLAIN: MODE_PLAIN,
    RISK_LABEL: RISK_LABEL,
    slugify: slugify,
    mcpToolPattern: mcpToolPattern,
    mcpNames: mcpNames,
    parseMcpInventory: parseMcpInventory,
    summarizeAccess: summarizeAccess,
    accessCard: accessCard,
    POWER_LEVELS: POWER_LEVELS,
    SUPER_MODES: SUPER_MODES,
    RISK_RANK: RISK_RANK,
    powerLevel: powerLevel,
    powerLevelOf: powerLevelOf,
    applyPowerLevel: applyPowerLevel,
    hasSecrets: hasSecrets,
    agentEntry: agentEntry,
    agentGraph: agentGraph,
  };
});
