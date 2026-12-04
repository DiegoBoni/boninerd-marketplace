# Changelog

Todos los cambios de los plugins de este marketplace. Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/); versiones con [SemVer](https://semver.org/lang/es/).
Las versiones son por plugin: cada entrada indica a cuál corresponde.

## [1.0.1] - 2026-12-04

### agent-builder

#### Corregido
- Panel "Tu agente, en resumen": las listas "No puede", "Controles" y "A tener en cuenta" se desarmaban cuando el glosario subrayaba una palabra (cada pedazo de texto ocupaba su propia celda). Ahora cada renglón se lee de corrido.

#### Agregado
- Test que evita que vuelva a pasar (94 tests).

## [1.0.0] - 2026-12-04

### agent-builder

Primera versión pública.

- Fábrica de agentes: estudio visual en un solo HTML para crear subagentes de Claude Code con los 19 campos del frontmatter.
- "Contale qué agente querés": configuración completa a partir de una descripción escrita o dictada.
- Plantillas por área (RR. HH., Legal, Atención al cliente, Finanzas, Marketing, Seguridad) y técnicas, con nivel de riesgo.
- Permisos permitidos y bloqueados con casillas, conectores MCP (solo nombres), asistencia de Claude para redactar y glosario.
- Validador CLI, ficha de aprobación para TI y empaquetado como plugin para Cowork / Claude Code.
- 93 tests automáticos.
