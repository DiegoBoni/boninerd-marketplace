# Frontmatter de un subagente — referencia completa

Fuente: https://code.claude.com/docs/en/sub-agents.md (snapshot **2026-12-03**).
La fuente de verdad ejecutable es `scripts/agent-spec.js` (la usan el validador y el estudio visual).
Si la doc oficial cambió, esa doc manda: avisale al usuario y actualizá `agent-spec.js`.

Un agente es un `.md` con **frontmatter YAML** entre `---` + el **cuerpo** (que es su system prompt).
Solo `name` y `description` son obligatorios. Los campos desconocidos se **ignoran en silencio**
(por eso un typo como `tool:` no da error: simplemente no hace nada).

## Dónde vive (scope)

| Scope | Ruta | Notas |
|---|---|---|
| project | `.claude/agents/<name>.md` | Se versiona con el repo. Los `mcpServers`/`hooks` inline piden confiar en la carpeta. |
| user | `~/.claude/agents/<name>.md` | Disponible en todos tus proyectos. |
| plugin | `<plugin>/agents/<name>.md` | **Ignora** `hooks`, `mcpServers`, `permissionMode` e `initialPrompt`. |
| cli | `claude --agents '<json>'` | **Ignora** `color` y `experimental`. Solo dura esa sesión. |
| managed | `<managed-settings>/.claude/agents/` | Política de la organización. |

## Los 19 campos

### Identidad
| Campo | Tipo | Req. | Si se omite | Notas |
|---|---|---|---|---|
| `name` | string | **sí** | El archivo es "documentación": no se carga | Máx. 256. Sin `:` ni `-` inicial. Los hooks lo reciben como `agent_type`. |
| `description` | string | **sí** | Claude Code omite el archivo | Es lo que decide el **ruteo automático**. Decí *cuándo* usarlo; sumá "use proactively" si querés delegación sin pedirla. |
| `color` | enum | no | Sin color | `red blue green yellow purple orange pink cyan`. Se ignora en `--agents`. |

### Capacidades
| Campo | Tipo | Si se omite | Notas |
|---|---|---|---|
| `tools` | lista / CSV | **Hereda TODAS** (incluidas MCP) | Allowlist. Admite `mcp__servidor__*` y `Agent(tipo1, tipo2)` (el allowlist de `Agent(...)` solo rige para agentes de hilo principal). |
| `disallowedTools` | lista / CSV | No quita nada | Se aplica **primero**. Un specifier tipo `Bash(git push *)` quita la herramienta entera. |

Herramientas que **siempre** se le sacan a un subagente: `AskUserQuestion`, `EnterPlanMode`, `ExitPlanMode`,
`ScheduleWakeup`, `Workflow`, `propose_skills`, `WaitForMcpServers`, `EndConversation`.

### Cerebro
| Campo | Tipo | Si se omite | Notas |
|---|---|---|---|
| `model` | string | Parámetro de invocación → `CLAUDE_CODE_SUBAGENT_MODEL` → modelo de la conversación | Alias `sonnet opus haiku fable`, ID completo o `inherit`. |
| `effort` | enum | Hereda el de la sesión | `low medium high xhigh max`. Depende del modelo; `CLAUDE_CODE_EFFORT_LEVEL` tiene prioridad. |
| `maxTurns` | int | Sin límite | Al llegar, devuelve resultado parcial y Claude puede reanudarlo. |
| `autoCompactWindow` | int | Ventana por defecto | **≥ 100000**. Desde v2.1.296. |

### Ejecución
| Campo | Tipo | Si se omite | Notas |
|---|---|---|---|
| `permissionMode` | enum | Hereda el de la conversación | `default acceptEdits auto dontAsk bypassPermissions plan` (`manual` = `default`). La sesión principal en `bypassPermissions`/`acceptEdits`/`auto` lo **pisa**; en `plan` siempre queda `plan`. Ignorado en plugins. |
| `background` | bool | Los agentes lanzados por Claude ya van en segundo plano | `true` fuerza segundo plano. |
| `omitClaudeMd` | bool | Carga los CLAUDE.md | `true` arranca sin los de usuario/proyecto/local (los de política sí cargan). Desde v2.1.271. |
| `isolation` | enum | Mismo checkout que la sesión | Único valor: `worktree`. Necesita repo git; se borra solo si no hubo cambios. |

### Conocimiento
| Campo | Tipo | Si se omite | Notas |
|---|---|---|---|
| `skills` | lista | No precarga | Inyecta el contenido **completo** de cada skill al arrancar (hasta 32). Cuesta contexto; no sirven las de `disable-model-invocation: true`. |
| `memory` | enum | Sin memoria | `user project local`. Suma `Read`/`Write`/`Edit` a sus herramientas (aunque `tools` no las liste). |
| `initialPrompt` | string | Sin primer turno | Solo cuando corre como agente **principal** (`--agent` o setting `agent`). Ignorado en plugins. |

### Conexiones
| Campo | Tipo | Si se omite | Notas |
|---|---|---|---|
| `mcpServers` | lista | Solo los heredados | Nombre de uno ya configurado o definición inline `{ nombre: { type, command/url… } }`. `type`: `stdio http sse ws`. Ignorado en plugins. |
| `hooks` | mapa | Sin hooks propios | Corren solo mientras el agente está activo. Eventos: `PreToolUse PostToolUse Stop`. Un script que sale con código 2 bloquea. Ignorado en plugins. |

### Avanzado
| Campo | Tipo | Si se omite | Notas |
|---|---|---|---|
| `experimental.cacheTtl` | `5m` / `1h` | TTL por defecto | Desde v2.1.248. `1h` se ignora si la suscripción usa créditos de uso. Ignorado en `--agents`. |

## Presupuesto y detalles que muerden

- Las descripciones de **todos** los agentes cuentan para un presupuesto combinado de ~15.000 tokens: descripciones largas en muchos agentes se truncan.
- Si dos agentes de la misma carpeta comparten `name`, Claude Code carga solo uno.
- YAML inválido o sin `name`/`description` → el archivo se **saltea sin avisar**. Por eso conviene validar siempre.
- `claude plugin validate <carpeta agents>` usa el parser real; el validador de esta skill usa un subconjunto propio de YAML (mapas, listas, flow `[a, b]`/`{a: 1}`, strings con comillas, `|`/`>`, comentarios; sin anchors ni tags).
- Orden canónico que emite esta skill: name, description, tools, disallowedTools, model, permissionMode, maxTurns, autoCompactWindow, skills, mcpServers, hooks, memory, background, omitClaudeMd, effort, isolation, color, initialPrompt, experimental.

## Conectores MCP y permisos (cómo se combinan)

- Con `tools` **omitido** el agente hereda todo, conectores incluidos. Con `tools` como lista, las herramientas MCP **hay que nombrarlas**: `mcp__<servidor>__*` (todas) o `mcp__<servidor>__<herramienta>` (una).
- Claude Code normaliza el nombre del servidor reemplazando lo que no sea `[A-Za-z0-9_-]` por `_`: `claude.ai Gmail` → `mcp__claude_ai_Gmail__*`.
- `disallowedTools` se aplica **primero**: sirve para dejar un conector en solo lectura bloqueando sus acciones de escritura.
- Declarar un servidor en `mcpServers` sin permitirlo en `tools` (lista explícita) lo deja inutilizable: el validador lo avisa (`mcp-not-allowed`).
- Los conectores propios de un agente (definición inline) viven solo mientras corre ese agente. No pongas claves en el archivo: usá variables de entorno.

## Modelo de riesgo que usa el estudio (`summarizeAccess`)

Es una heurística para explicar, no una garantía de seguridad. Nivel **alto**: puede ejecutar comandos, hereda todas las herramientas o usa `bypassPermissions`.
**Medio**: modifica archivos, sale a internet, delega, usa conectores, memoria, `auto`/`acceptEdits`. **Bajo**: solo lee y busca. La ficha de aprobación
(`validate-agent.js --card` o el estudio) lista qué puede y qué no, y los controles (límite de pasos, herramientas limitadas, sin conectores…).
