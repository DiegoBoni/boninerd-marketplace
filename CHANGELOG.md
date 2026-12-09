# Changelog

Todos los cambios de los plugins de este marketplace. Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/); versiones con [SemVer](https://semver.org/lang/es/).
Las versiones son por plugin: cada entrada indica a cuál corresponde.

## [1.5.1] - 2026-12-09

### agent-builder

#### Corregido
- **Organigrama de "Mis agentes"**: las tarjetas cortaban los textos (el plugin y la descripción se pisaban) y las flechas de un coordinador a agentes de dos pisos más abajo pasaban por detrás de otra tarjeta, como si salieran de ella. Ahora las tarjetas son más grandes y no se achican, los detalles van en dos filas ordenadas (modelo, poder y riesgo arriba; herramientas, conectores, subagentes de Claude Code y memoria abajo) y esas flechas largas van por un carril al costado.
- 1 test nuevo (118 en total).

## [1.5.0] - 2026-12-09

### agent-builder

#### Cambiado
- **El comando para usar un agente como asistente principal ahora es `/<plugin>:agente`** (antes `/<plugin>:principal`). Es más fácil de recordar y de escribir: por ejemplo `/max:agente`. Los plugins que ya armaste siguen con `:principal` hasta que los actualices con "Actualizar el plugin": ahí se pasan solos al comando nuevo y se les cargan las instrucciones actuales del agente (antes el comando quedaba con las viejas).
- 2 tests nuevos (117 en total).

## [1.4.0] - 2026-12-09

### agent-builder

#### Agregado
- **Organigrama en "Mis agentes"**: cuando hay agentes que se pasan trabajo entre sí, el panel los dibuja como el organigrama de una empresa: arriba quien coordina, abajo a quienes les delega. Cada tarjeta muestra el color del agente, para qué sirve, su modelo, nivel de poder, riesgo, cuántas herramientas y conectores tiene, si recuerda entre conversaciones y qué subagentes de Claude Code usa. Las flechas distinguen a quién *puede* llamar (lo tiene declarado), a quién le *entrega* su resultado al terminar y a quién solo *nombra* para delegarle. Tocá una tarjeta para abrir ese agente. Los agentes que trabajan solos quedan en la lista de abajo.
- `agentEntry()` resume los rasgos del agente y `agentGraph()` arma el organigrama (4 tests nuevos, 115 en total).

## [1.3.0] - 2026-12-07

### agent-builder

#### Corregido
- **Guardar en Cowork no hacía nada**: "Instalar en Cowork" solo copiaba un texto; con el portapapeles bloqueado decía "Copiado" sin copiar nada, y el aviso quedaba tapado por la ventana. Ahora el botón le manda el pedido directo a Claude; si la vista no lo permite, copia de verdad (y si tampoco, muestra el texto para copiarlo a mano). Los avisos se ven siempre.
- **Actualizar el plugin no cumplía su función**: el mismo problema del botón, y además solo se buscaban los plugins de `~/.claude/plugins`. Ahora también se encuentran los que guarda Cowork, así que aparecen en "Mis agentes" y `update-plugin.js` los puede rearmar.
- Guardar o actualizar justo después de abrir un agente podía usar el archivo anterior.

#### Agregado
- **Responder las dudas desde el panel principal**: un campo por pregunta, un checklist para validar los supuestos y "Ajustar el agente con mis respuestas".
- La Fábrica pide la capacidad `comments` para hablarle a Claude (hay que volver a abrirla para tenerla).
- 4 tests nuevos (111 en total).

## [1.2.0] - 2026-12-06

### agent-builder

#### Agregado
- **Editar los agentes de tus plugins subidos**: en "Mis agentes", los de plugins que subiste a tu cuenta ("My Uploads", por ejemplo con "Instalar en Cowork") ya no son solo lectura. Se editan en la Fábrica y "Actualizar el plugin" le pide a Claude que lo rearme completo (sin perder sus otras skills ni agentes), con la versión nueva, para instalarlo encima. Los de plugins de otros siguen siendo para ver o copiar.
- `scripts/update-plugin.js`: rearma un plugin con un agente editado (`--cowork` para el botón de instalar de Cowork). El `.zip` ahora acepta archivos binarios.
- **Guardar agente** pasa a ser un botón desplegable que explica cada destino antes de elegir: 💻 Claude Code en esta computadora, ☁️ Cowork como plugin (para usarlo en remoto) y 🧰 otras formas. Cada uno dice qué ganás y qué ajustes no se aplican.
- **Skills a elegir**: la Fábrica lista tus skills (`scripts/list-skills.js`; `--no-skills` para no cargarlas) y tildás las que el agente trae precargadas. Aclara que precargar no es dar permiso.
- **Trabajo en equipo**: delegar en otros agentes (se elige de la lista disponible y suma `Agent(...)` a las herramientas) y pasarle el resultado a otro al terminar.
- **Artefacto que mantiene**: pegás el link de un artefacto de claude.ai y el agente recibe las herramientas del conector para actualizarlo (nunca borrarlo), con instrucciones para hacerlo con cuidado.
- **Memoria y conversaciones largas**: explica dónde se guarda la memoria del agente, cómo funciona la compactación y cómo usar un solo chat por agente.
- **Cuándo arranca**: el primer mensaje y una programación para despertarlo a una hora (tarea programada de la app, rutina en la nube o terminal con cron).
- 6 tests nuevos (107 en total).

## [1.1.0] - 2026-12-05

### agent-builder

#### Agregado
- **Niveles de poder** en "Qué puede y qué no puede tocar": 🌱 Podado (solo mira), ⚖️ Moderado (archivos e internet, sin comandos) y ⚡ Superagente (acceso completo, sin límite de pasos). Cada uno muestra qué puede, qué no y su riesgo; si los permisos se tocan a mano queda como "Personalizado".
- Superagente con tres modos: pide permiso para lo delicado (por defecto), edita archivos sin preguntar, o **sin frenos** (`bypassPermissions`), que pide una confirmación explícita.
- Nuevo nivel de riesgo **máximo** (acceso completo o comandos + sin frenos), en el resumen, la ficha de aprobación (que ahora también dice el nivel de poder) y un aviso nuevo del validador (`superagent-unbounded`).
- **Mis agentes**: lista los agentes de la cuenta (`~/.claude/agents`, `.claude/agents` del proyecto y los de plugins instalados o sincronizados) con nivel de poder, riesgo y errores. "Ver y editar" los carga en el estudio con una barra de edición; "Guardar cambios" reemplaza el archivo dejando una copia `.bak`, directo desde el navegador (Chrome o Edge, eligiendo la carpeta) o con un comando de terminal / texto para Claude. Los de plugins se ven y se copian como agente propio.
- `scripts/list-agents.js` (con `--json`, `--redact`, `--no-plugins`). `open-studio.js` y `make-artifact.js` cargan la lista (`--no-agents` para no hacerlo); en el artefacto va sin rutas de la máquina y sin el contenido de agentes que parecen tener claves.
- **Instalar en Cowork**: botón nuevo en "Guardarlo como plugin". Copia un pedido para pegar en el chat de Cowork; Claude arma el plugin y aparece en el chat con el botón para instalarlo, sin bajar ni subir archivos. Al terminar un agente en Cowork, la skill también lo ofrece.
- `make-plugin.js --cowork` arma `<plugin>.plugin`, y `--out` acepta una carpeta (la de salida de Cowork).
- 7 tests nuevos (101 en total).

### Repositorio

#### Corregido
- La versión con niveles de poder y "Mis agentes" se mergeó sin publicarse: nadie subió la versión ni creó el tag. Ahora la Release sale **sola al mergear a main** cuando la versión del plugin todavía no tiene Release, y el CI de cada PR avisa si un plugin cambió sin subir la versión.
- `scripts/bump-version.sh` sube la versión en la rama del PR (y convierte "Sin publicar" en la entrada de la versión); `scripts/release.sh` queda para publicar directo desde main.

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
