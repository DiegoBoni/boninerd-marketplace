---
# ════════════════════════════════════════════════════════════════════════════
#  PLANTILLA COMPLETA DE SUBAGENTE DE CLAUDE CODE — los 19 campos del frontmatter
#  Fuente: https://code.claude.com/docs/en/sub-agents.md (snapshot 2026-12-03)
#
#  Sirve para VER todo lo que se puede configurar. No es un default: casi todo es
#  opcional. Borrá cada línea que no necesites (omitir = hereda el comportamiento
#  de la conversación principal). Solo `name` y `description` son obligatorios.
# ════════════════════════════════════════════════════════════════════════════

# ── IDENTIDAD ───────────────────────────────────────────────────────────────
name: release-guardian            # OBLIGATORIO. Único. Sin ":" ni "-" al inicio. Conviene kebab-case.
description: >-                   # OBLIGATORIO. Decide cuándo Claude delega acá: decí CUÁNDO usarlo.
  Verifica que un release esté listo: tests, changelog y versión.
  Use proactively before tagging or publishing a release.
color: green                      # red | blue | green | yellow | purple | orange | pink | cyan (se ignora con --agents)

# ── CAPACIDADES ─────────────────────────────────────────────────────────────
tools: Read, Grep, Glob, Bash, Write, mcp__github__*, mcp__playwright__*   # Allowlist. Omitido = hereda TODO (incluidas las MCP). Admite Agent(a, b).
disallowedTools: mcp__github__delete_branch            # Denylist: se aplica primero, quita de lo heredado o de `tools`.

# ── CEREBRO ─────────────────────────────────────────────────────────────────
model: sonnet                     # sonnet | opus | haiku | fable | ID completo | inherit
effort: high                      # low | medium | high | xhigh | max (según el modelo)
maxTurns: 25                      # Tope de turnos agénticos; al llegar devuelve resultado parcial.
autoCompactWindow: 150000         # Tokens de la ventana de auto-compactación. Mínimo 100000. (v2.1.296+)

# ── EJECUCIÓN ───────────────────────────────────────────────────────────────
permissionMode: default           # default | acceptEdits | auto | dontAsk | bypassPermissions | plan. La sesión principal puede pisarlo.
background: false                 # true = siempre en segundo plano.
omitClaudeMd: false               # true = arranca sin los CLAUDE.md de usuario/proyecto/local. (v2.1.271+)
isolation: worktree               # worktree = copia aislada del repo en un git worktree temporal.

# ── CONOCIMIENTO ────────────────────────────────────────────────────────────
skills:                           # Se inyectan COMPLETAS en el contexto al arrancar (hasta 32).
  - release-checklist
memory: project                   # user | project | local. Memoria persistente; agrega Read/Write/Edit a sus tools.
initialPrompt: Revisá el estado del release actual y listá los bloqueos.   # Solo si corre como agente principal (--agent).

# ── CONEXIONES ──────────────────────────────────────────────────────────────
mcpServers:                       # Nombre de un servidor ya configurado, o definición inline { nombre: config }.
  - github
  - playwright:
      type: stdio                 # stdio | http | sse | ws
      command: npx
      args:
        - -y
        - "@playwright/mcp@latest"
hooks:                            # Corren SOLO mientras este agente está activo: PreToolUse | PostToolUse | Stop.
  PreToolUse:
    - matcher: Bash
      hooks:
        - type: command
          command: ./scripts/validate-command.sh

# ── AVANZADO ────────────────────────────────────────────────────────────────
experimental:
  cacheTtl: 1h                    # 5m | 1h — TTL del prompt cache. (v2.1.248+)
---

Sos el guardián de releases. Nada se publica sin tu visto bueno.

Cuando te invoquen:
1. Verificá que los tests pasen y que la versión coincida con el changelog.
2. Revisá que no haya cambios sin commitear ni TODOs bloqueantes.
3. Usá tu memoria para acordarte de problemas de releases anteriores.

Devolvé: LISTO / NO LISTO, la lista de bloqueos con evidencia y los próximos pasos.
Nunca borres ramas ni publiques por tu cuenta.
