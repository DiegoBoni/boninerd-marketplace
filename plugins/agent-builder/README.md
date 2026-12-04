# agent-builder · Fábrica de agentes

<p align="center"><img src="../../docs/images/critters.gif" alt="Un bichito distinto para cada plantilla de agente" width="300"></p>

Crea **subagentes de Claude Code completos** sin tener que saber YAML: un estudio visual donde contás qué querés que haga el agente
(escrito o dictado), elegís qué puede y qué no puede tocar, y te llevás el archivo listo, validado contra la documentación oficial.

Pensado para **equipos de empresa y gente no técnica**: todo arranca limitado (solo leer) y cada permiso se explica en lenguaje simple con su nivel de riesgo.

## Qué trae

- **"Contale qué agente querés"**: describís el rol en lenguaje natural y Claude arma la configuración completa, con lo que supuso y hasta 3 preguntas para confirmar.
- **Plantillas por área**: RR. HH., Legal, Atención al cliente, Finanzas, Marketing, Seguridad y técnicas, cada una con su nivel de riesgo.
- **Permisos en criollo**: herramientas permitidas y bloqueadas con casillas, por grupo; nunca deja `bypassPermissions` por accidente.
- **Conectores MCP**: trae los tuyos (solo nombre y tipo, nunca claves ni URLs) y te deja habilitarlos en solo lectura.
- **Asistencia de Claude** para redactar la descripción, las instrucciones y el primer mensaje.
- **Ficha de aprobación** para TI / Compliance: riesgo, qué puede y qué no, controles.
- **Guardar como plugin** para Cowork y Claude Code, con comando `/<plugin>:principal` incluido.
- **Validador** de los 19 campos del frontmatter con sugerencias tipo *"¿quisiste decir…?"*.
- **Glosario** integrado (38 términos) y una carita pixel-art con el color de cada agente.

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
| *"Abrí la fábrica de agentes"* | Abre el estudio visual con tus conectores cargados. |
| *"Armame un agente que revise contratos sin modificarlos"* | Lo diseña por chat, decide los 19 campos y lo valida. |
| *"Revisá este agente: .claude/agents/x.md"* | Corre el validador y explica cada hallazgo. |
| *"Haceme la ficha de aprobación de este agente"* | Genera la ficha de riesgo para TI. |
| *"Empaquetá este agente como plugin"* | Genera el `.zip` instalable en Cowork / Claude Code. |

### Desde la terminal

Las rutas son relativas a la carpeta de la skill (`skills/agent-builder/`). Requiere **Node 18+**.

```bash
node scripts/open-studio.js --open
```

```bash
node scripts/validate-agent.js .claude/agents/mi-agente.md --strict
```

```bash
node scripts/validate-agent.js .claude/agents/mi-agente.md --card
```

```bash
node scripts/make-plugin.js .claude/agents/mi-agente.md --out mi-agente.zip
```

Sin Node: abrí `skills/agent-builder/studio/agent-studio.html` directo en el navegador.

## Privacidad

- Los conectores se leen **solo por nombre, tipo y estado**: claves, URLs, headers, argumentos y variables de entorno se descartan (cubierto por tests).
- La lista de conectores y el borrador quedan solo en tu navegador.
- El estudio publicado como artefacto **no** declara acceso a conectores a propósito: así nadie que abra la página puede usar los tuyos.

## Desarrollo

```bash
cd skills/agent-builder && node --test tests/agent-builder.test.js
```

Si cambiás `scripts/agent-spec.js` o `studio/studio.src.html`, regenerá el estudio con `node scripts/build-studio.js` (`--check` falla si quedó desactualizado; la CI lo verifica).

---

Un desarrollo de **[BoniNerd](https://boninerd.com)** · Licencia [MIT](../../LICENSE)
