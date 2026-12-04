# Cómo escribir el system prompt (el cuerpo del `.md`)

El frontmatter configura **qué puede hacer** el agente; el cuerpo define **cómo piensa**. Es lo único que el
subagente ve de su rol (más el prompt de delegación y, salvo `omitClaudeMd`, los CLAUDE.md).

## Estructura que funciona

1. **Rol en una línea** — "Sos un/a X. Tu único trabajo es Y." Un agente = una responsabilidad.
2. **Qué hacer al ser invocado** — pasos numerados y concretos (qué mirar, qué correr, cómo verificar).
3. **Criterios / checklist** — verificables, no aspiracionales ("sin secretos hardcodeados", no "buen código").
4. **Formato de salida** — el subagente devuelve **un solo mensaje** al principal; decile exactamente cómo
   estructurarlo (resumen, hallazgos por prioridad, evidencia `archivo:línea`, próximos pasos).
5. **Límites** — qué NO debe hacer ("no modifiques archivos", "no publiques por tu cuenta").

`BODY_SKELETON` en `scripts/agent-spec.js` trae este esqueleto listo para completar.

## Reglas prácticas

- **Contexto cero**: el subagente arranca sin la conversación. Escribí el prompt asumiendo que no sabe nada
  del proyecto; que lea lo que necesite (`git diff`, archivos, CLAUDE.md).
- **Evidencia sobre opinión**: pedile que cite archivo y línea, y que verifique cada hallazgo antes de reportarlo.
- **Sin relleno**: "si no hay nada que reportar, decilo" evita hallazgos inventados.
- **Coherencia con el frontmatter**: si el prompt dice "no modifiques archivos", `tools` no debería incluir
  `Edit`/`Write` (ojo: `Bash` también puede escribir). Si dice "usá tu memoria", poné `memory`.
- **Idioma**: el del usuario final del agente. La `description` conviene que incluya también términos en inglés
  si se espera delegación automática desde conversaciones en inglés ("use proactively…").
- **Largo**: 150–600 palabras suele alcanzar. Si crece mucho, probablemente son dos agentes, o hay que
  mover conocimiento estable a una **skill** y precargarla con `skills:`.

## `description`: el campo más importante

Claude decide delegar leyendo **solo** la `description`. Fórmula: *qué hace* + *cuándo usarlo* + (opcional) *"use proactively"*.

- Mal:  `Ayuda con código.`
- Bien: `Revisa código recién modificado en busca de bugs y riesgos de seguridad. Use proactively after writing or modifying code.`

## Elegir herramientas (mínimo privilegio)

| Rol | `tools` razonable |
|---|---|
| Revisor / auditor (solo lectura) | `Read, Grep, Glob` (+ `Bash` si necesita `git diff`, sabiendo que puede escribir) |
| Debugger / implementador | `Read, Edit, Write, Bash, Grep, Glob` |
| Investigador web | `Read, Grep, Glob, WebFetch, WebSearch` |
| Consulta de base de datos | `Bash` + `PreToolUse` hook que bloquee escrituras |
| Coordinador | `Agent(tipo1, tipo2), Read, Grep, Glob` (solo si corre como agente principal) |

**Omitir `tools` no es "sin herramientas": es "todas".** Si querés un agente acotado, listalas.

## Cuando el texto lo redacta Claude (asistente del estudio)

El estudio le pide a Claude la `description`, las instrucciones o el `initialPrompt` con un pedido que incluye **qué puede y qué no puede hacer el agente**,
para que el texto sea coherente con sus permisos. Aun así: leelo antes de aceptarlo, comprobá que no prometa acciones que `tools` no permite
(p. ej. "corregí el archivo" con un agente de solo lectura) y que la `description` diga **cuándo** usarlo.
