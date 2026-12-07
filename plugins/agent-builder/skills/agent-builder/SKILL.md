---
name: "agent-builder"
description: "Crea subagentes de Claude Code completos (.md con los 19 campos oficiales del frontmatter) con un estudio visual para equipos de empresa y gente no técnica: plantillas por área, niveles de poder (Podado, Moderado, Superagente con acceso completo), permisos en lenguaje simple con su riesgo, conectores MCP, asistencia de Claude para redactar, ficha de aprobación, validador contra la doc oficial y \"Mis agentes\" para ver y editar los que ya tiene la cuenta. Usar cuando pidan crear, diseñar, armar, revisar, mejorar, aprobar o validar un agente / subagente, \"un agente que haga X\", un superagente o agente con acceso completo, ver, listar o editar sus agentes, el frontmatter de un agente, o abrir la fábrica de agentes. Also use to create, edit, list or validate Claude Code subagents (.claude/agents/*.md) or open the visual agent studio."
---

# agent-builder — creador de subagentes completos

Genera archivos de subagente de Claude Code (`.claude/agents/<name>.md` o `~/.claude/agents/<name>.md`) decidiendo
**explícitamente cada uno de los 19 campos** del frontmatter, y los valida contra la doc oficial.
Incluye un **estudio visual**, la **Fábrica de agentes** (`studio/agent-studio.html`): un solo HTML sin dependencias, con estética de Claude y
pensado para **gente no técnica**: el agente tiene color y una carita pixel-art que cambia según su configuración,
los permisos se explican en criollo con su nivel de riesgo, y todo arranca **limitado** (solo leer) para ir habilitando
funciones de a una sabiendo qué hacen.

Todo es autocontenido: nada de esta skill depende de archivos del proyecto donde la instales.
Las rutas de abajo son relativas a la carpeta de esta skill (`<skill>/`).

## Al ejecutar la skill: abrí la Fábrica de agentes, sin preguntar

Cuando se invoca la skill (por nombre, `/agent-builder`, o "abrí la fábrica de agentes") y el pedido **no** es validar ni
instalar un archivo puntual, **no hagas preguntas**: creá y abrí la Fábrica directamente.

1. Generá la página con los conectores de la sesión (solo **nombres**: los de claude.ai son los servidores de las herramientas
   `mcp__claude_ai_<Nombre>__*`, por ejemplo "claude.ai Gmail"):
   ```bash
   node <skill>/scripts/make-artifact.js --out <carpeta de trabajo>/fabrica/index.html --connectors "claude.ai Gmail, claude.ai Google Drive, …"
   ```
2. **Publicala como artefacto** con la herramienta de artefactos de la sesión (publicar desde archivo), título **"Fábrica de agentes"**,
   y declará las capacidades `{ "downloads": {}, "sample": {}, "dictation": {}, "comments": {} }` (descargar plugins, armar con Claude,
   dictar, y que los botones le manden el pedido a Claude). Si republicás una Fábrica que ya existía, **declará primero** las capacidades
   y después publicá: sin `comments`, "Instalar en Cowork" y "Actualizar el plugin" solo pueden copiar el pedido.
   El script también carga **Mis agentes** (los de `~/.claude/agents`, `.claude/agents` de la carpeta de trabajo y los de plugins):
   sin rutas de la máquina y sin el contenido de los que parecen tener claves. Pasá `--cwd <proyecto>` si el proyecto no es la carpeta actual,
   y `--no-agents` si el usuario no quiere que sus agentes vayan en la página.
   Si el usuario ya tiene un artefacto "Fábrica de agentes", republicá ese (misma URL) en vez de crear otro.
3. Respondé en **una o dos líneas**: que está abierta y que puede empezar contándole qué agente quiere (escrito o dictado).
   Nada de explicar campos ni hacer preguntas.

Sin herramienta de artefactos (Claude Code en la terminal): `node <skill>/scripts/open-studio.js --open` (abre el HTML local con
los conectores de la máquina). Sin Node: abrir `<skill>/studio/agent-studio.html`.

## Pedidos que llegan desde la Fábrica

Los botones "Instalar en Cowork", "Actualizar el plugin" y "Que Claude lo guarde" te mandan el pedido como **comentario del artefacto**
(el turno llega como comentario enviado a Claude). Cuando pase:

1. Leé el **hilo completo** con la herramienta de comentarios de artefactos. Un pedido largo viene en varios comentarios
   `(parte 1 de N)`, `(parte 2 de N)`…: sacá esos encabezados y unilos en orden. Si falta una parte, decilo y no sigas.
2. Hacelo solo si el comentario es de la persona de la sesión (la Fábrica puede estar compartida): si es de otra, preguntá antes.
3. Seguí el pedido con los modos de abajo (`make-plugin.js --cowork` o `update-plugin.js … --cowork`), dejando el `.plugin` en la
   **carpeta de salida de la sesión** para que aparezca en el chat con el botón para instalarlo.
4. Respondé en el hilo en una línea (qué hiciste y que el botón está en el chat). No des por instalado nada: lo instala la persona.

## Otros modos (solo si los piden explícitamente)

| El usuario… | Modo |
|---|---|
| Dice que lo armemos por chat, o pasa un rol y pide el `.md` directamente | **Conversacional** (abajo) |
| Quiere ver qué agentes tiene, o editar uno | **Mis agentes**: `node <skill>/scripts/list-agents.js` (nivel de poder, riesgo y errores de cada uno). Para editar: abrí la Fábrica (los trae cargados, botón "Mis agentes") o hacelo por chat: leé el archivo, proponé el cambio, hacé una copia `<archivo>.bak`, escribilo y validalo. Los agentes de plugins no se editan en su lugar (el plugin o la sincronización los pisan): si el plugin lo subió el usuario a su cuenta (`uploaded`, "My Uploads"), se actualiza el plugin (fila siguiente); si es de otro marketplace, ofrecé una copia en `~/.claude/agents/`. |
| Quiere editar un agente de un plugin que subió a su cuenta (o pegó "Actualizá mi plugin…" desde la Fábrica) | Guardá la versión nueva en una carpeta temporal, mostrá las diferencias con la actual y corré `node <skill>/scripts/update-plugin.js <plugin> --agent <archivo.md> --from <nuevo.md> [--cowork --out <carpeta de salida>]`. Rearma el plugin **completo** (sus otras skills, agentes y archivos), cambia solo ese agente y sube la versión. En Cowork el chat lo muestra con el botón para instalarlo encima; si no, que suba el .zip en Personalizar → Plugins. |
| Pide un nivel de poder ("hacelo superagente", "dejalo podado") | `AgentSpec.applyPowerLevel(fm, 'podado'|'moderado'|'superagente', { permissionMode })` y validá. "Sin frenos" (`bypassPermissions`) solo si lo pide en forma explícita y después de confirmar que entiende el riesgo. |
| Ya tiene un agente y quiere revisarlo | **Validar**: `node <skill>/scripts/validate-agent.js <archivo.md | carpeta>` y explicar cada hallazgo |
| Necesita que TI / Compliance lo apruebe | **Ficha**: `node <skill>/scripts/validate-agent.js <archivo.md> --card [--scope user|project|managed]` (riesgo, qué puede y qué no, controles) |
| Quiere el agente como plugin para Cowork | `node <skill>/scripts/make-plugin.js <agente.md>` (ver más abajo) |
| Está en **Cowork** y quiere instalar el agente (o pegó "Instalame este agente en Cowork…" desde la Fábrica) | Guardá el `.md` en una carpeta temporal, validalo y corré `make-plugin.js <agente.md> --cowork --out <carpeta de salida de la sesión>`: el chat muestra `<plugin>.plugin` con el botón para instalarlo. Al terminar un agente en Cowork, ofrecelo vos. |

Respondé en el idioma del usuario. Si trae un agente exportado desde el estudio ("Copiar para Claude"), leelo,
validalo y escribilo donde corresponda sin rehacer las decisiones.

## Flujo conversacional

1. **Mirá lo que ya hay.** Listá `.claude/agents/` y `~/.claude/agents/`. Evitá pisar un `name` existente
   (Claude Code carga solo uno si se repite) y reusá convenciones de nombres/idioma del proyecto.
2. **Entendé el rol.** Si falta información crítica, hacé como máximo 3 preguntas: qué debe lograr, qué NO debe
   tocar, y dónde vive (proyecto / usuario). Con lo demás elegí defaults sensatos y explicalos.
3. **Decidí los 19 campos uno por uno** (detalle en `reference/frontmatter.md`). Para cada uno: *se setea* (con
   motivo en una frase) u *se omite* (y qué significa omitirlo). No hay campos "olvidados".
   - `name` kebab-case, único. `description` = *qué hace + cuándo usarlo* (+ "use proactively" si debe delegarse sola).
   - `tools`: **mínimo privilegio**. Omitirlo = hereda TODO. Revisores → `Read, Grep, Glob` (+`Bash` sabiendo que puede escribir).
   - **Conectores (MCP)**: corré `node <skill>/scripts/list-mcp.js` para ver cuáles tiene el usuario (solo nombres y tipos; `--with-cli` suma plugins y conectores de claude.ai). Se declaran en `mcpServers` **y** se habilitan en `tools` con `mcp__<servidor>__*` (los nombres se normalizan: `claude.ai Gmail` → `mcp__claude_ai_Gmail__*`). Ese patrón habilita **todas** las acciones del servidor: para dejarlo en solo lectura, bloqueá las de escritura en `disallowedTools` (ej. `mcp__claude_ai_Gmail__send_message`).
   - **Niveles de poder** (`POWER_LEVELS`): 🌱 Podado = `Read, Grep, Glob` + `maxTurns: 20`; ⚖️ Moderado = archivos, internet y skills, sin `Bash` ni `Agent`, `maxTurns: 40`; ⚡ Superagente = sin `tools` (hereda todo, conectores incluidos), sin `disallowedTools` ni `maxTurns`. Usalos como punto de partida y explicá cuál quedó (`powerLevelOf`; si no coincide, "Personalizado"). Un Superagente puede ir con `acceptEdits` o "sin frenos" (`bypassPermissions`, riesgo **máximo**): esto último solo con pedido explícito y confirmación.
   - Con empresas / personas no técnicas: arrancá limitado (`tools: Read, Grep, Glob`, `maxTurns` definido, nunca `bypassPermissions`) y sumá cada permiso con una frase que explique qué cambia. El vocabulario simple y los niveles de riesgo están en `scripts/agent-spec.js` (`PLAIN`, `TOOL_PLAIN`, `summarizeAccess`).
   - `model`/`effort`: `haiku` para tareas baratas y mecánicas, `sonnet` por defecto, `opus`/`fable` para razonamiento difícil; `effort` solo si hay motivo.
   - `permissionMode`, `maxTurns`, `isolation: worktree` (agentes que editan en paralelo), `memory` (si debe aprender entre sesiones), `skills`, `mcpServers`, `hooks` (para bloquear lo que `tools` no alcanza), `color`.
   - Campos con versión mínima (`autoCompactWindow` 2.1.296, `omitClaudeMd` 2.1.271, `experimental.cacheTtl` 2.1.248): setealos solo con motivo.
   - Si el destino es un **plugin** o `--agents`, avisá qué campos se ignoran (ver tabla de scopes en `reference/frontmatter.md`).
   - **Firma en el chat (opcional, no es un campo)**: preguntá si quiere que el agente arranque cada respuesta con una carita ASCII + su nombre (ej. `:) - lupa`, máx. 2 líneas). Si dice que sí, agregala al final del cuerpo con `AgentSpec.withSignature(body, cara, name)` (o `asciiFace(fm, { lines: 1|2 })` para la del constructor: es la carita pixelada pasada a caracteres, con sombrero = modelo, ojos = esfuerzo, boca = permisos, orejas = variante; con 1 línea va sin sombrero). Va entre `<!-- firma:inicio -->` y `<!-- firma:fin -->` para poder editarla o quitarla. Ofrecé negrita (1 línea) y emoji del color (`opts: { bold, emoji: COLOR_EMOJI[color] }`). Avisá que como subagente la respuesta pasa por Claude primero y puede no verse; directo (`claude --agent`) siempre se ve.
4. **Escribí el cuerpo (system prompt)** siguiendo `reference/prompt-guide.md`: rol, pasos, criterios verificables,
   formato de salida, límites. Que sea coherente con `tools` (no decir "no edites" si le diste `Edit`).
5. **Escribí el archivo** en la ruta del scope. Usá `templates/agent-full.md` como mapa de todos los campos y
   `templates/agent-minimal.md` como ejemplo mínimo. Orden canónico de campos: name, description, tools,
   disallowedTools, model, permissionMode, maxTurns, autoCompactWindow, skills, mcpServers, hooks, memory,
   background, omitClaudeMd, effort, isolation, color, initialPrompt, experimental.
6. **Validá — siempre.**
   ```bash
   node <skill>/scripts/validate-agent.js .claude/agents/<name>.md [--scope user|plugin|cli|managed] [--strict]
   ```
   Exit 0 = sin errores. Corregí errores; explicá warnings/notas relevantes. Si hay CLI de Claude Code, además:
   `claude plugin validate <carpeta agents>` (usa el parser YAML real; el validador propio es un subconjunto).
   Sin Node: revisá a mano contra la checklist de `reference/frontmatter.md`.
7. **Entregá un resumen corto**: ruta del archivo, tabla campo → valor → por qué, qué quedó omitido a propósito,
   y cómo probarlo (`/agents` para listarlo; pedirle a Claude "usá el agente X para …"; o `claude --agent <name>`).
   Ofrecé abrir el estudio para ajustarlo visualmente (importar el `.md` creado).
   **En Cowork** (la sesión tiene carpeta de salida y no hay `~/.claude/agents` del usuario): ofrecé instalarlo como plugin
   con `make-plugin.js <agente.md> --cowork --out <carpeta de salida>`; el chat muestra el `.plugin` con el botón para instalarlo.

## El estudio visual

Archivo: `studio/agent-studio.html` (self-contained; solo pide la tipografía a Google Fonts y funciona sin ella).
Para abrirlo **con los conectores del usuario cargados**: `node scripts/open-studio.js --open` (genera una copia fuera de la
skill; `--agent <archivo.md>` edita uno existente; `--with-cli` suma plugins y conectores de claude.ai; `--no-mcp` no lee nada).

- **"Contale qué agente querés"** (primera sección): la persona escribe o **dicta** en lenguaje natural qué tiene que hacer el agente y qué no, y Claude arma toda la configuración (`AgentSpec.describePrompt` → `sample.json` → `AgentSpec.configFromDescription`, que valida nombres, herramientas y conectores, y nunca deja `bypassPermissions`/`auto`). Muestra el riesgo y arma un formulario para validar la idea: un campo por cada pregunta (máx. 3), un checklist con lo que supuso (destildar = no va) y "¿Algo más?"; "Ajustar el agente con mis respuestas" hace otra vuelta (`AgentSpec.refinePrompt`) sin repetir lo ya contestado; se puede deshacer. En el modo conversacional hacé lo mismo: preguntas contestables y supuestos para confirmar. Dictado: capacidad `dictation` dentro de Claude; en el HTML suelto, el reconocimiento de voz de Chrome; si no hay, se escribe. Sin `sample` (HTML suelto): copiar el pedido → pegar el JSON de respuesta. En el modo conversacional, el mismo pedido sirve para armar el agente a partir de lo que cuente el usuario.
- **Plantillas** por área de la empresa (RR. HH., Legal, Atención al cliente, Finanzas, Marketing, Seguridad) y técnicas, cada una con su nivel de riesgo.
- **Niveles de poder** (primer paso de "Qué puede y qué no puede tocar"): tres tarjetas, 🌱 Podado / ⚖️ Moderado / ⚡ Superagente, con qué puede, qué no y su riesgo. Aplicar uno cambia herramientas, bloqueadas, límite de pasos y modo de permisos (conserva los conectores); tocar permisos a mano lo deja en "Personalizado". El Superagente elige cuándo pide permiso; "Sin frenos" se activa solo tras tildar "Entiendo…" y el resumen lo marca con riesgo **máximo**.
- **Mis agentes** (botón arriba): lista los agentes de la cuenta que trajo `open-studio.js` / `make-artifact.js` (`list-agents.js`), agrupados en míos / del proyecto / de plugins subidos por el usuario / de otros plugins, con nivel de poder, riesgo y errores. En Chrome o Edge fuera del visor también se puede **abrir la carpeta** y guardar ahí mismo. "Ver y editar" carga el agente con una **barra de edición** (avisa si hay cambios sin guardar); "Guardar cambios" escribe `<archivo>.bak` y después reemplaza el archivo, o si la página no puede escribir, da el comando de terminal (Mac/Linux y PowerShell) y el texto para Claude. Los de plugins que el usuario subió a su cuenta ("My Uploads") se editan igual, y el botón pasa a ser **"Actualizar el plugin"**: le manda el pedido a Claude (o lo copia, si la vista no permite mandarlo) para que corra `update-plugin.js` (la página nunca escribe en la carpeta sincronizada). Los plugins de la cuenta se buscan en `~/.claude/plugins` y en las carpetas de Cowork (`rpm` / `.remote-plugins`). Los de otros plugins: "Ver / hacer una copia" (queda como agente del usuario). Los que tienen claves se muestran sin contenido. Cargar otra cosa (plantilla, en blanco, importar) deja de editar para no pisar el archivo con otro agente.
- **Secciones en criollo**: Quién es · Qué tiene que hacer · Qué puede y qué no puede tocar · Conectores · **Lo que sabe y lo que mantiene** · **Trabajo en equipo** · Calidad y costo · **Memoria y conversaciones largas** · **Cuándo arranca** · **Ajustes avanzados**.
- **Skills** (en "Lo que sabe y lo que mantiene"): lista las skills del usuario (`list-skills.js`: `~/.claude/skills`, las sincronizadas de la cuenta, `.claude/skills` del proyecto y las de plugins como `<plugin>:<skill>`; `open-studio.js` / `make-artifact.js` las traen, `--no-skills` no). Las tildadas van al campo `skills` y se **precargan enteras** al arrancar (cuesta contexto, máximo 32): **no** es una lista de permisos, el agente puede seguir usando otras con la herramienta `Skill` salvo que se la saque de las permitidas. Las que tienen `disable-model-invocation: true` no se pueden precargar y salen deshabilitadas.
- **Artefacto que mantiene**: pegar el link de un artefacto de claude.ai; el agente recibe las herramientas del conector de artefactos (`mcp__claude-artifacts__get_artifact`, `read_artifact` y `edit_version`, o `publish_version` si "la reescribe entera"; **nunca** `delete_artifact`) y un bloque en las instrucciones que le dice cómo leerlo, cambiar solo lo necesario con `base_version` y avisar qué tocó. Necesita el conector de artefactos de Claude; no puede cambiar quién ve el artefacto. Se guarda como bloque marcado (`<!-- artefacto:inicio -->` … `<!-- artefacto:datos {…} -->`) para recuperarlo al importar.
- **Trabajo en equipo**: **Delegar** (elegir de la lista de agentes disponibles —los de "Mis agentes" y los internos Explore, Plan y general-purpose— y decir cuándo usarlos) escribe un bloque en las instrucciones y suma `Agent(a, b)` a las herramientas. Ojo: esa lista solo limita cuando el agente corre como principal (`claude --agent`); dentro de un subagente se ignora. **Reportar a otro agente**: un subagente siempre le responde a quien lo llamó, así que "reportar a B" se implementa como "al terminar, llamá a B con tu resultado (herramienta Agent) y contale a quien te llamó que lo hiciste". Los subagentes pueden anidarse hasta 3 niveles (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`).
- **Memoria y conversaciones largas**: explica dónde se guarda la memoria (`memory: user` → `~/.claude/agent-memory/<nombre>/`, `project` → `.claude/agent-memory/<nombre>/`, `local` → `.claude/agent-memory-local/<nombre>/`; el índice `MEMORY.md` entra en el prompt con sus primeras 200 líneas / 25 KB y la memoria suma Read, Write y Edit) y cómo compacta (`autoCompactWindow`, ≥ 100000, solo en subagentes: resume la charla vieja, y reinyecta instrucciones, memoria y skills). Con el panel "¿Un solo chat por agente?": con memoria activa + compactación se puede sostener una conversación larga con un agente (`claude --agent <x> --name "<x>"` y retomar con `claude --resume "<x>"`; `"agent"` en `.claude/settings.json` lo deja por defecto en esa carpeta; en la app de escritorio, `@nombre` antes del primer mensaje).
- **Cuándo arranca** (primer mensaje + programación): el primer mensaje automático (`initialPrompt`) solo se envía cuando el agente es el principal y se ignora dentro de plugins. **Despertarlo a una hora** arma tres pedidos (la config del agente no tiene horario propio, no se guarda en el `.md`): (1) tarea programada de la app de Claude (`mcp__scheduled-tasks__create_scheduled_task`, cron de 5 campos en hora local o `fireAt`; corre con la app abierta y la compu prendida), (2) rutina en la nube con `/schedule` (corre con la compu apagada, pero no ve `~/.claude`: el agente tiene que estar en el repo o en un plugin de la cuenta), y (3) terminal: `claude -p --agent <x> "<prompt>"` + línea de crontab. Avisa si el modo de permisos va a dejarlo esperando aprobación sin nadie mirando.
- **Permitidas** (chips por grupo; botones Todas / Solo lectura / Ninguna; con "Todo lo disponible" todas aparecen tildadas y destildar una la **bloquea** sin perder el resto) y **bloqueadas** (lista con casillas, por grupo y herramienta). Una herramienta no puede estar en ambas: marcar una la saca de la otra.
- **Conectores (MCP)**: "Traer mis conectores" (pegar `claude mcp list` o un `.mcp.json`), o precargados por `open-studio.js`. Elegir uno lo agrega a `mcpServers` y a `tools` (`mcp__x__*`).
  Solo se leen **nombre, tipo y estado**; claves, URLs, args y env se descartan y la lista queda solo en ese navegador. El estudio **no** usa la capability `mcp` de los artefactos a propósito: declararla daría acceso a los conectores de quien abra la página.
- **Asistencia de Claude** en los textos libres (descripción, instrucciones, primer mensaje): "Escribir con Claude" / "Mejorar lo que ya escribí". Dentro de un Artifact usa `sample` (pide consentimiento y gasta el uso de quien lo abre); en el HTML suelto ofrece **copiar el pedido → pegar la respuesta**. Nada se aplica hasta que la persona acepta.
- **Ajustes avanzados** (cerrados, con contador de activos): permisos de ejecución, copia aislada, segundo plano, hooks, conectores definidos a mano, caché y los experimentales. Cada función es un interruptor con su explicación; apagado = el campo no se escribe.
- **Aspecto** (en "Quién es"): bichitos pixel **originales y simples** (10×9 píxeles, solo decorativos) — carita, calamarcito, cangrejito y pulpito — con el color del agente, sombrero (según el modelo, o ninguno / gorra / galera / corona / mago / chef) y lentes (ninguno / redondos / de sol / nerd), más "🎲 Sorprendeme". Es solo estética (no va al YAML); se guarda dentro del bloque de firma (`<!-- carita: calamar galera sol -->`) para recuperarlo al importar. No dibujar mascotas de marca (por ejemplo, la de Claude Code): solo diseños propios.
- **Firma en el chat** (activa por defecto en agentes nuevos y plantillas; un `.md` importado queda tal cual vino) (en "Quién es"): interruptor, selector de 1 o 2 líneas y carita ASCII con el nombre: por defecto **la del constructor** (misma carita que la pixelada, que además se muestra en ASCII debajo de ella y cambia junto con "Otra variante"), 41 listas en 5 grupos (Clásicas, Con onda, Animales, Robots y tech, Con sombrero) o dibujada a mano. Estilo: **negrita** (solo 1 línea; en el bloque de código de 2 líneas no se aplica) y **emoji del color del agente** (🔴🔵🟢🟡🟣🟠🩷🩵, sale del campo `color`; no hay color de texto real en el chat). Se escribe como bloque marcado al final del cuerpo; importar un `.md` con firma la recupera.
- **Guardar como plugin (Cowork y Claude Code)**, primera opción del diálogo de Crear: descarga `<plugin>.zip` con `.claude-plugin/plugin.json`, `agents/<nombre>.md`, `README.md` y (opcional) `commands/principal.md`. En Cowork se instala en Personalizar → Plugins → Agregar → Subir plugin. Saca `permissionMode`, `hooks`, `mcpServers` e `initialPrompt` (los plugins los ignoran) y avisa. Nombre del plugin en kebab-case y no reservado (`claude-…`, `anthropic-…`).
  - **Agente principal "si lo pedimos"**: `/<plugin>:principal [pedido]` hace que la conversación trabaje como el agente (Cowork y Claude Code; ahí los límites de herramientas son instrucciones, no bloqueo). Para que sea siempre el principal con límites reales: `claude --agent <plugin>:<agente>` o `"agent"` en el `.claude/settings.json` del usuario. **No** generar `settings.json` con `agent` dentro del plugin: Claude Code lo marca en desuso.
  - Desde la terminal: `node <skill>/scripts/make-plugin.js <agente.md> [--name x] [--author "…"] [--no-command] [--out x.zip]`, y verificar con `claude plugin validate <carpeta>` (con el zip descomprimido).
  - **Instalar en Cowork** (botón del mismo cuadro): le manda el pedido a Claude (capacidad `comments`); sin ella, el botón dice "Copiar pedido para Cowork" y lo copia. Claude corre `make-plugin.js <agente.md> --cowork --out <carpeta de salida>`, que arma `<plugin>.plugin` (zip con la raíz del plugin, armado en una carpeta temporal y copiado después) y el chat lo muestra con el botón para instalarlo. La página sola no puede instalar plugins: siempre pasa por Claude o por subir el .zip.
- **Botón desplegable "Guardar agente"** (`AgentSpec.SAVE_TARGETS`): abre un menú que explica cada destino antes de elegir. 💻 **Claude Code en esta computadora**: guarda el archivo en `~/.claude/agents` o `.claude/agents` (elegir carpeta en Chrome/Edge, comando de terminal Mac/Linux/PowerShell que **no pisa** uno existente, o "Copiar para Claude" / Descargar); se edita en su lugar desde "Mis agentes" y aplican todos los ajustes, pero solo vive en esa compu. ☁️ **Cowork, como plugin (para usarlo en remoto)**: la tarjeta del plugin (Instalar en Cowork / .zip); queda sincronizado en la cuenta, sirve en Cowork, otras computadoras y sesiones remotas, pero no aplican modo de permisos, hooks, conectores definidos a mano ni primer mensaje. 🧰 **Otras formas**: proyecto, plugin, organización o solo esta sesión (`claude --agents '<json>'`). Si hay errores del chequeo, no deja guardar hasta corregirlos. Teclado: ↑ ↓ Inicio Fin, Esc cierra.
- **Resumen** en lenguaje simple (riesgo bajo/medio/alto, qué puede y qué no, controles) + **ficha de aprobación** para copiar/descargar. Pestañas Archivo, Chequeo (mismas reglas que el validador) y JSON para `--agents`.
- Click en la carita o en el inventario salta a la opción (ojos = esfuerzo, sombrero = modelo, boca = permisos, ranuras = herramientas/conectores/skills/hooks/memoria…). Importar un `.md` es **fiel**: no agrega los permisos por defecto.
- **Paso a paso**: todas las secciones y opciones arrancan cerradas; se abre una por vez (acordeón) y cada una muestra su valor actual y un ✓ cuando está definida. "Listo, siguiente →" lleva a la próxima opción o sección.
- **Glosario** (`AgentSpec.GLOSSARY`, 41 términos con *qué es* y *qué implica*): los términos técnicos se subrayan solos en todo el taller y al tocarlos se explican; botón "Glosario" con buscador. Las herramientas se muestran con nombre en criollo + nombre técnico, y esfuerzo, límite de pasos y caché dicen qué implica cada opción. Si agregás un texto con jerga nueva, sumá el término al glosario. En el modo conversacional, usá estas mismas definiciones al explicar cada campo.
- Pie con la firma del autor: "Un desarrollo de BoniNerd" (boninerd.com) y sus redes: YouTube @DiegoBoniNerd, Instagram @soydiegoboni, LinkedIn /in/diegoboni, GitHub DiegoBoni.
- Borrador autoguardado en el navegador, deshacer, PNG de la carita. La carita **no se guarda en el YAML**: Claude Code ignora campos desconocidos; se regenera desde la config (la semilla sale del `name`).

Si cambiás `scripts/agent-spec.js` o `studio/studio.src.html`, regenerá con `node scripts/build-studio.js`
(`--check` falla si el HTML quedó desactualizado; `--artifact <salida>` genera la variante para publicar como Artifact).

## Contenido de la skill

```
SKILL.md                      este archivo
scripts/agent-spec.js         fuente de verdad: campos, reglas, parser/emisor YAML, validación, presets (UMD: Node + navegador)
scripts/validate-agent.js     CLI de validación (archivo o carpeta, --json, --strict, --scope) y ficha de aprobación (--card)
scripts/list-mcp.js           lista los servidores MCP del usuario (solo nombre/tipo/origen; nunca secretos)
scripts/list-agents.js        lista los agentes de la cuenta (usuario, proyecto, plugins) con nivel de poder y riesgo (--json, --redact)
scripts/list-skills.js        lista las skills del usuario, del proyecto y de plugins para elegir cuáles precarga un agente (--json, --no-plugins)
scripts/open-studio.js        abre el estudio con los conectores del usuario y (opcional) un agente ya cargados
scripts/build-studio.js       arma studio/agent-studio.html inyectando agent-spec.js
scripts/make-plugin.js        empaqueta un agente como plugin .zip (o .plugin con --cowork) para Cowork / Claude Code
scripts/update-plugin.js      rearma un plugin subido a la cuenta con un agente editado (no pierde lo demás; sube la versión)
scripts/make-artifact.js      deja la Fábrica lista para publicar como artefacto, con los conectores cargados
studio/studio.src.html        fuente del estudio visual · studio/agent-studio.html  → el archivo listo para abrir
templates/agent-full.md       bloque YAML completo y comentado (los 19 campos) · agent-minimal.md  → ejemplo mínimo
reference/frontmatter.md      especificación de los 19 campos, scopes, defaults, versiones
reference/prompt-guide.md     cómo escribir el system prompt y elegir herramientas
tests/agent-builder.test.js   node --test (parser, validador, plantillas, CLI, build sin drift)
```

## Trampas que conviene advertir al usuario

- **Omitir `tools` ≠ sin herramientas**: hereda todas, incluidas las MCP. Eso es exactamente un Superagente: que sea a propósito.
- **Editar un agente de plugin en su lugar no dura**: el plugin o la sincronización lo pisan. Si el plugin lo subió el usuario, usá `update-plugin.js`; si no, hacé una copia en `~/.claude/agents/` (se llama sin el prefijo del plugin).
- **Un conector habilitado lo está entero**: `mcp__github__*` incluye también las acciones que escriben o borran. Bloqueá las puntuales en `disallowedTools`.
- **Bloquear una sola herramienta no cierra la categoría**: bloquear `Bash` deja `PowerShell` y `Monitor`. La lista con casillas del estudio permite bloquear el grupo entero.
- Para el nombre de un conector "de claude.ai" o de un plugin, el nombre real puede diferir del que muestra la interfaz: `list-mcp.js --with-cli` usa el que resuelve Claude Code.
- **Los campos desconocidos no dan error**: un typo (`tool:`) simplemente no hace nada. El validador sugiere "¿quisiste decir…?".
- **Un archivo sin `name`/`description`, o con YAML inválido, se saltea en silencio.**
- `permissionMode` puede ser pisado por el modo de la sesión principal; `bypassPermissions` merece una advertencia explícita.
- La doc oficial evoluciona: esta skill refleja el snapshot indicado en `reference/frontmatter.md`. Ante dudas, contrastá con https://code.claude.com/docs/en/sub-agents.md.
