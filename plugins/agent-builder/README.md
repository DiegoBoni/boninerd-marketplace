# agent-builder · Fábrica de agentes

<p align="center"><img src="../../docs/images/critters.gif" alt="Un bichito distinto para cada plantilla de agente" width="300"></p>

Crea **subagentes de Claude Code completos** sin tener que saber YAML: un estudio visual donde contás qué querés que haga el agente
(escrito o dictado), elegís qué puede y qué no puede tocar, y te llevás el archivo listo, validado contra la documentación oficial.

Pensado para **equipos de empresa y gente no técnica**: todo arranca limitado (solo leer) y cada permiso se explica en lenguaje simple con su nivel de riesgo.

## Qué trae

- **"Contale qué agente querés"**: describís el rol en lenguaje natural y Claude arma la configuración completa, con lo que supuso y hasta 3 preguntas para confirmar.
- **Plantillas por área**: RR. HH., Legal, Atención al cliente, Finanzas, Marketing, Seguridad y técnicas, cada una con su nivel de riesgo.
- **Niveles de poder**: 🌱 **Podado** (solo mira), ⚖️ **Moderado** (archivos e internet, sin comandos) y ⚡ **Superagente** (acceso completo). El Superagente puede ir "sin frenos" (`bypassPermissions`) solo después de una confirmación explícita, y se marca con riesgo **máximo**.
- **Permisos en criollo**: herramientas permitidas y bloqueadas con casillas, por grupo; nunca deja `bypassPermissions` por accidente.
- **Mis agentes**: ves los agentes que ya tenés (los tuyos, los del proyecto y los de tus plugins) con su nivel de poder y su riesgo, y los editás desde el estudio. Al guardar queda una copia `.bak` del anterior. Los de plugins se ven y se copian como agente tuyo.
- **Skills a elegir**: de la lista de tus skills, tildás cuáles trae precargadas el agente (ojo: se cargan enteras al arrancar; no es una lista de permisos).
- **Trabajo en equipo**: elegís de la lista de agentes disponibles a cuáles puede **delegarles** y a cuál le **pasa su resultado** al terminar.
- **Artefacto que mantiene**: pegás el link de un artefacto y el agente lo actualiza (con las herramientas del conector de artefactos, sin poder borrarlo).
- **Memoria y compactación explicadas**: dónde se guarda la memoria del agente, cómo compacta la conversación y si se puede usar **un solo chat por agente**.
- **Programarlo**: lo despierta a una hora (tarea programada de la app, rutina en la nube o terminal) con el primer mensaje que le pongas.
- **Guardar agente** (desplegable): 💻 en esta computadora para Claude Code, ☁️ como plugin para Cowork y uso remoto, o 🧰 otras formas; cada una explica qué ganás y qué no se aplica.
- **Conectores MCP**: trae los tuyos (solo nombre y tipo, nunca claves ni URLs) y te deja habilitarlos en solo lectura.
- **Asistencia de Claude** para redactar la descripción, las instrucciones y el primer mensaje.
- **Ficha de aprobación** para TI / Compliance: riesgo, qué puede y qué no, controles.
- **Guardar como plugin** para Cowork y Claude Code, con comando `/<plugin>:principal` incluido.
- **Validador** de los 19 campos del frontmatter con sugerencias tipo *"¿quisiste decir…?"*.
- **Glosario** integrado (41 términos) y una carita pixel-art con el color de cada agente.

## Instalación

1. **Cowork (recomendado, se actualiza solo):** *Personalizar → Plugins* → agregar un marketplace → pegá `https://github.com/DiegoBoni/boninerd-marketplace` → instalá **Agent Builder**.
2. **Claude Code / terminal:**
   ```text
   /plugin marketplace add DiegoBoni/boninerd-marketplace
   /plugin install agent-builder@boninerd
   ```
3. **A mano (Claude.ai):** subí el [.skill de la última versión](https://github.com/DiegoBoni/boninerd-marketplace/releases/latest/download/agent-builder.skill) en *Skills*. Así no se actualiza solo.

Guía completa, paso a paso con capturas: [README principal](../../README.md#-cómo-se-usa-paso-a-paso).

## Cómo se usa

Pedile a Claude cualquiera de estas cosas:

| Pedido | Qué pasa |
|---|---|
| *"Abrí la fábrica de agentes"* | Abre el estudio visual con tus conectores y tus agentes cargados. |
| *"Mostrame mis agentes"* | Lista tus agentes con su nivel de poder y su riesgo, y los podés editar en el estudio. |
| *"Armame un agente que revise contratos sin modificarlos"* | Lo diseña por chat, decide los 19 campos y lo valida. |
| *"Revisá este agente: .claude/agents/x.md"* | Corre el validador y explica cada hallazgo. |
| *"Haceme la ficha de aprobación de este agente"* | Genera la ficha de riesgo para TI. |
| *"Empaquetá este agente como plugin"* | Genera el `.zip` instalable en Cowork / Claude Code. |
| *"Instalame este agente en Cowork"* | En Cowork, muestra el plugin en el chat con el botón para instalarlo (también desde el botón **Instalar en Cowork** de la Fábrica). |
| *"Actualizá mi plugin con este agente"* | Para los plugins que subiste a tu cuenta: rearma el plugin completo con el agente editado (en la Fábrica: **Mis agentes → Ver y editar → Actualizar el plugin**). |

### Desde la terminal

Las rutas son relativas a la carpeta de la skill (`skills/agent-builder/`). Requiere **Node 18+**.

```bash
node scripts/open-studio.js --open
```

```bash
node scripts/list-agents.js
node scripts/list-skills.js
```

```bash
node scripts/validate-agent.js .claude/agents/mi-agente.md --strict
```

```bash
node scripts/validate-agent.js .claude/agents/mi-agente.md --card
```

```bash
node scripts/make-plugin.js .claude/agents/mi-agente.md --out mi-agente.zip
node scripts/make-plugin.js .claude/agents/mi-agente.md --cowork --out <carpeta>   # mi-agente.plugin para Cowork
```

Sin Node: abrí `skills/agent-builder/studio/agent-studio.html` directo en el navegador.

## Privacidad

- Los conectores se leen **solo por nombre, tipo y estado**: claves, URLs, headers, argumentos y variables de entorno se descartan (cubierto por tests).
- La lista de conectores y el borrador quedan solo en tu navegador.
- **Mis agentes** en el artefacto: va sin rutas de tu máquina, y los agentes que parecen tener claves (conectores con `env`/`headers`, tokens) van sin contenido; esos se editan desde Claude Code. Con `--no-agents` no se carga ninguno. Las skills van sin rutas (solo nombre y descripción); `--no-skills` no carga ninguna.
- El estudio publicado como artefacto **no** declara acceso a conectores a propósito: así nadie que abra la página puede usar los tuyos.

## Desarrollo

```bash
cd skills/agent-builder && node --test tests/agent-builder.test.js
```

Si cambiás `scripts/agent-spec.js` o `studio/studio.src.html`, regenerá el estudio con `node scripts/build-studio.js` (`--check` falla si quedó desactualizado; la CI lo verifica).

---

Un desarrollo de **[BoniNerd](https://boninerd.com)** · Licencia [MIT](../../LICENSE)
