<p align="center">
  <img src="docs/images/banner.png" alt="Fábrica de agentes: creá agentes de IA para tu equipo sin escribir código" width="100%">
</p>

<p align="center">
  <a href="https://github.com/DiegoBoni/boninerd-marketplace/releases/latest"><img src="https://img.shields.io/github/v/release/DiegoBoni/boninerd-marketplace?display_name=release&label=%C3%BAltima%20versi%C3%B3n&color=d97757" alt="Última versión"></a>
  <a href="https://github.com/DiegoBoni/boninerd-marketplace/actions/workflows/ci.yml"><img src="https://github.com/DiegoBoni/boninerd-marketplace/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/tests-100%20pasando-2ea44f" alt="100 tests">
  <img src="https://img.shields.io/badge/Cowork%20%C2%B7%20Claude%20Code%20%C2%B7%20Claude.ai-compatible-8a63d2" alt="Compatible con Cowork, Claude Code y Claude.ai">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licencia-MIT-green" alt="Licencia MIT"></a>
</p>

<p align="center">
  <b>Armá un agente de IA para tu equipo como quien completa un formulario.</b><br>
  Le contás qué tiene que hacer, elegís cuánto poder tiene, y te llevás el agente listo, validado y con su carita propia. 👾<br>
  ¿Ya tenés agentes? También los ves y los editás desde ahí.
</p>

<p align="center">
  <a href="#-instalación">Instalar</a> ·
  <a href="#-cómo-se-usa-paso-a-paso">Cómo se usa</a> ·
  <a href="#-mis-agentes-ver-y-editar-los-que-ya-tenés">Mis agentes</a> ·
  <a href="#-pedíselo-a-claude">Pedíselo a Claude</a> ·
  <a href="#-preguntas-frecuentes">Preguntas</a> ·
  <a href="#english">English</a>
</p>

---

## ✨ ¿Qué es esto?

**BoniNerd Marketplace** es un catálogo de plugins para Claude, gratis y abierto. El primero es **Agent Builder · Fábrica de agentes**: un taller visual para crear *subagentes*, esos asistentes especializados que Claude puede llamar para una tarea puntual (revisar contratos, clasificar tickets, auditar código…).

Está pensado para **gente que no programa**:

| | |
|---|---|
| 🗣️ **Lo contás como a una persona** | Escribís o dictás qué querés y Claude arma toda la configuración. |
| 🧩 **Plantillas por área** | RR. HH., Legal, Atención al cliente, Finanzas, Marketing, Seguridad y técnicas. |
| 🔒 **Arranca limitado** | Por defecto solo puede leer. Cada permiso se explica en criollo y muestra su nivel de riesgo. |
| ⚡ **Tres niveles de poder** | 🌱 Podado, ⚖️ Moderado o ⚡ Superagente con acceso completo, y el riesgo siempre a la vista. |
| 🗂️ **Mis agentes** | Ves los agentes que ya tenés (tuyos, del proyecto y de tus plugins) y los editás sin miedo: queda una copia del anterior. |
| 🔌 **Tus apps** | Gmail, Drive, Slack, Notion, GitHub… con un click, y en solo lectura si querés. |
| ✅ **Validado** | Chequea los 19 campos contra la documentación oficial antes de dejarte crearlo. |
| 📋 **Ficha para TI** | Un resumen de riesgo listo para que Compliance lo apruebe. |
| 👾 **Con personalidad** | Cada agente tiene su bichito pixel-art que cambia según cómo lo configures. |

<p align="center">
  <img src="docs/images/critters.gif" alt="Un bichito distinto para cada plantilla de agente" width="360">
</p>

---

## 🚀 Instalación

### 1. En Cowork, con el link de GitHub ⭐ *recomendado*

La forma más fácil, y **se mantiene actualizada sola**: Cowork queda conectado a este repositorio y cada versión nueva te llega automáticamente.

1. En Cowork, abrí **Personalizar → Plugins** y elegí **agregar un marketplace**.
2. Pegá el link del repositorio:
   ```text
   https://github.com/DiegoBoni/boninerd-marketplace
   ```
3. Buscá **Agent Builder** en la lista y tocá **Instalar**.
4. Listo. Pedile a Claude: *"abrí la fábrica de agentes"*. 🎉

> 💡 Si tu organización administra los plugins, puede que tengas que pedirle a quien administra Claude que agregue el marketplace.

### 2. En Claude Code o desde la terminal

Para quienes ya usan Claude Code. Dentro de Claude Code:

```text
/plugin marketplace add DiegoBoni/boninerd-marketplace
/plugin install agent-builder@boninerd
```

O desde la terminal:

```bash
claude plugin marketplace add DiegoBoni/boninerd-marketplace
```

```bash
claude plugin install agent-builder@boninerd
```

Reiniciá Claude Code. Para recibir las actualizaciones solas, activalas una vez: `/plugin` → **Marketplaces** → `boninerd` → **Enable auto-update**.

<details>
<summary>👥 <b>Instalarlo para todo un equipo de desarrollo</b></summary>

Agregá esto al `.claude/settings.json` de tu repositorio. Quien abra el proyecto con Claude Code va a ver el marketplace y se le va a ofrecer instalar el plugin:

```json
{
  "extraKnownMarketplaces": {
    "boninerd": {
      "source": { "source": "github", "repo": "DiegoBoni/boninerd-marketplace" }
    }
  },
  "enabledPlugins": {
    "agent-builder@boninerd": true
  }
}
```

</details>

### 3. Subiendo el archivo a mano (Claude.ai)

Si no podés agregar marketplaces: bajá **[agent-builder.skill](https://github.com/DiegoBoni/boninerd-marketplace/releases/latest/download/agent-builder.skill)** (el link trae siempre la última versión) y subilo en la sección **Skills** de la configuración de Claude. Ojo: así **no se actualiza solo**, tenés que volver a bajarlo cuando salga una versión nueva.

### 🔄 ¿Cómo me entero de las versiones nuevas?

| Lo instalaste con… | Actualizaciones |
|---|---|
| Cowork + link de GitHub | ✅ Automáticas |
| Claude Code con auto-update | ✅ Automáticas |
| Claude Code sin auto-update | `claude plugin marketplace update boninerd` y después `claude plugin update agent-builder@boninerd` |
| Archivo `.skill` | Volvé a bajarlo. Para que te avise GitHub: **Watch → Custom → Releases** |

Qué cambió en cada versión: [CHANGELOG](CHANGELOG.md) · [Releases](https://github.com/DiegoBoni/boninerd-marketplace/releases)

---

## 🛠️ Cómo se usa, paso a paso

Pedile a Claude *"abrí la fábrica de agentes"* y se abre el taller. Todo va de arriba hacia abajo, una sección por vez, y cada una te marca con un ✓ cuando está lista.

### Paso 1 · Contale qué agente querés

Escribilo (o tocá **Dictar** y decilo en voz alta) como se lo explicarías a un compañero nuevo: qué tiene que hacer, con qué información, qué **no** puede tocar y cómo querés que responda. Tocá **Armar el agente** y Claude completa todo lo demás. Después lo revisás tranquilo.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.png">
  <img src="docs/images/hero-light.png" alt="Pantalla principal de la Fábrica de agentes con el pedido escrito">
</picture>

### Paso 2 · O arrancá con una plantilla

¿No sabés por dónde empezar? Elegí una plantilla de tu área. Cada una trae permisos y textos ya pensados, y te muestra su nivel de riesgo.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/templates-dark.png">
  <img src="docs/images/templates-light.png" alt="Plantillas por área: RR. HH., Legal, Atención al cliente, Finanzas, Marketing y Seguridad">
</picture>

### Paso 3 · Dale identidad

Nombre, para qué sirve, color y su bichito: carita, calamarcito, cangrejito o pulpito, con sombrero y lentes. Es pura estética (no cambia lo que hace), pero ayuda a reconocer a cada agente de un vistazo. Si no te decidís: **🎲 Sorprendeme**.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/look-dark.png">
  <img src="docs/images/look-light.png" alt="Sección Aspecto: bichito, sombrero y lentes del agente">
</picture>

> 🕵️ El bichito también cuenta cosas: el **sombrero** es el modelo, los **ojos** el esfuerzo, la **boca** los permisos y los casilleros de abajo las herramientas. Tocá cualquier parte y te lleva a esa opción.

### Paso 4 · Decidí qué puede y qué no puede tocar

Lo más importante. Primero elegís un **nivel de poder**:

| Nivel | Qué puede | Riesgo |
|---|---|---|
| 🌱 **Podado** | Solo leer y buscar archivos. Ideal para consultas y para empezar. | Bajo |
| ⚖️ **Moderado** | Leer, crear y modificar archivos, buscar en internet y usar skills. Sin comandos ni delegar. | Medio |
| ⚡ **Superagente** | Todo: comandos, archivos, internet, otros agentes y todos tus conectores, sin límite de pasos. | Alto |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/power-dark.png">
  <img src="docs/images/power-light.png" alt="Nivel de poder: tarjetas Podado, Moderado y Superagente, con las opciones de cuándo pide permiso el superagente">
</picture>

El Superagente puede usar todo, pero igual elegís **cuándo te pide permiso**:

- **Pide permiso para lo delicado** (recomendado): puede todo, pero te pregunta antes de editar, ejecutar o enviar algo.
- **Edita archivos sin preguntar**: cambia archivos solo; los comandos siguen preguntando.
- **Sin frenos**: no pregunta nada. La Fábrica te pide tildar *"Entiendo el riesgo…"* antes de activarlo y lo marca con riesgo **máximo**. Usalo solo en una máquina o carpeta aislada.

> 🧭 Los niveles son un punto de partida: los conectores que elegiste no se tocan, y si después ajustás algún permiso a mano el agente pasa a **🛠 Personalizado**. Lo que armes contándole a Claude nunca sale "sin frenos": eso siempre lo activás vos.

Después ajustás cada herramienta, que tiene un nombre entendible, el nombre técnico al lado y su riesgo. Lo que quieras prohibir sí o sí va en **Qué NO puede hacer**.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/perms-dark.png">
  <img src="docs/images/perms-light.png" alt="Permisos: herramientas agrupadas con su nivel de riesgo">
</picture>

### Paso 5 · Conectalo con tus apps

Tildá las apps que necesita: Gmail, Google Drive, Slack, Notion, GitHub… La Fábrica **solo lee el nombre** de tus conectores, nunca claves ni contraseñas. Si querés que pueda leer el correo pero no mandar mails, bloqueás esa acción puntual.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/connectors-dark.png">
  <img src="docs/images/connectors-light.png" alt="Conectores: lista de apps con casillas para habilitarlas">
</picture>

### Paso 6 · Revisá el resumen (y pasale la ficha a TI)

A la derecha tenés siempre a tu agente **en criollo**: su nivel de riesgo, qué puede, qué no puede y qué controles tiene. Con **Copiar ficha de aprobación** te llevás ese resumen listo para que TI o Compliance lo apruebe antes de usarlo.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/summary-dark.png">
    <img src="docs/images/summary-light.png" alt="Resumen del agente: riesgo bajo, qué puede, qué no puede y controles" width="460">
  </picture>
</p>

### Paso 7 · Crealo 🎉

Tocá **Crear agente** y elegí cómo llevártelo:

- 📦 **Como plugin** para instalar en Cowork o Claude Code (con un comando para usarlo como asistente principal).
- 📁 **Directo en la carpeta** del proyecto.
- 💻 **Con un comando** de terminal (Mac, Linux o Windows) que no pisa nada existente.
- 📋 **Copiar para Claude** y que Claude lo guarde por vos.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/create-dark.png">
  <img src="docs/images/create-light.png" alt="Diálogo Crear el agente con las opciones de plugin, carpeta y terminal">
</picture>

Si algo está mal configurado, la Fábrica no te deja crearlo hasta corregirlo, y te dice exactamente qué y por qué.

---

## 🗂️ Mis agentes: ver y editar los que ya tenés

Arriba de todo está el botón **Mis agentes**. Ahí aparecen los agentes que ya tenés, separados en tres grupos:

| Grupo | Dónde viven | Qué podés hacer |
|---|---|---|
| **Míos** | `~/.claude/agents` (en todos tus proyectos) | Ver y editar |
| **De este proyecto** | `.claude/agents` del proyecto | Ver y editar |
| **De mis plugins** | Los plugins que instalaste o que te llegan de tu cuenta | Ver y hacer una copia tuya |

Cada uno muestra su **nivel de poder**, su **riesgo** y si tiene errores o avisos, así de un vistazo sabés cuál conviene revisar.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/agents-dark.png">
  <img src="docs/images/agents-light.png" alt="Mis agentes: lista de agentes con su nivel de poder, riesgo y botón Ver y editar">
</picture>

1. Tocá **Ver y editar**: el agente se carga en la Fábrica y arriba aparece una barra que dice qué archivo estás editando (y si hay cambios sin guardar).
2. Cambiá lo que quieras: el nivel de poder, las instrucciones, los conectores…
3. Tocá **Guardar cambios**. Antes de reemplazar el archivo se guarda una copia `.bak` del anterior, por si querés volver atrás.

¿Cómo se guarda? Depende de dónde abras la Fábrica:

- **En Chrome o Edge** (abriendo el HTML en tu compu): tocás **Abrir mis agentes** o **Abrir los de un proyecto**, elegís la carpeta y se guarda ahí mismo.
- **Dentro de Claude o en otro navegador**: la página no puede escribir en tu computadora, así que te da un **comando para la terminal** (Mac, Linux o Windows) o un texto para que **Claude lo guarde por vos** y te muestre qué cambia.

> 🔌 Los agentes de plugins no se editan en su lugar porque el plugin los pisa cuando se actualiza. Con **Ver / hacer una copia** te llevás uno igual como agente tuyo y lo cambiás tranquilo.

---

## 💬 Pedíselo a Claude

No hace falta abrir el taller: también funciona conversando.

| Decile a Claude… | Y pasa esto |
|---|---|
| *"Abrí la fábrica de agentes"* | Se abre el taller con tus conectores y tus agentes ya cargados. |
| *"Mostrame mis agentes y qué tan riesgosos son"* | Lista tus agentes con su nivel de poder y su riesgo. |
| *"Pasá a Kira a Moderado"* | Ajusta los permisos de un agente existente a ese nivel y lo valida. |
| *"Armame un agente que revise contratos sin modificarlos"* | Lo diseña por chat, decide cada campo y lo valida. |
| *"Revisá este agente: .claude/agents/soporte.md"* | Lo chequea contra la doc oficial y explica cada problema. |
| *"Haceme la ficha de aprobación de este agente para TI"* | Arma la ficha de riesgo: qué puede, qué no y qué controles tiene. |
| *"Empaquetá este agente como plugin"* | Genera el `.zip` listo para instalar en Cowork o Claude Code. |

<details>
<summary>⌨️ <b>Comandos para la terminal</b> (requiere Node 18+)</summary>

Desde la carpeta de la skill (`plugins/agent-builder/skills/agent-builder/`):

```bash
node scripts/open-studio.js --open
```

```bash
node scripts/list-agents.js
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

Sin Node: abrí `studio/agent-studio.html` con doble click y funciona igual (en Chrome o Edge, **Mis agentes** te deja elegir la carpeta y guardar ahí mismo).

</details>

---

## ❓ Preguntas frecuentes

<details>
<summary><b>¿Necesito saber programar?</b></summary>

No. Esa es la idea: describís el agente en lenguaje común y la Fábrica traduce todo a la configuración técnica. Hay un **Glosario** con 39 términos explicados, y cualquier palabra técnica subrayada se explica al tocarla.
</details>

<details>
<summary><b>¿Es seguro? ¿Qué datos lee?</b></summary>

- De tus conectores lee **solo nombre, tipo y estado**: claves, URLs, contraseñas y variables de entorno se descartan (hay tests automáticos que lo verifican).
- El borrador y la lista de conectores quedan **solo en tu navegador**.
- **Mis agentes**, cuando la Fábrica se abre dentro de Claude, va sin las rutas de tu computadora, y los agentes que parecen tener claves o tokens se muestran sin su contenido (esos se editan desde Claude Code).
- No manda nada a servidores propios ni tiene telemetría.
- Todo el código está acá para revisarlo antes de instalar.
</details>

<details>
<summary><b>¿Puedo hacer un agente que haga de todo?</b></summary>

Sí: elegí **⚡ Superagente**. Puede usar todas las herramientas y todos tus conectores, sin límite de pasos, y por defecto te sigue pidiendo permiso para lo delicado. Si además querés que no pregunte nada, activá **sin frenos** (la Fábrica te pide confirmarlo). Ojo: un agente así puede borrar, instalar o enviar cosas por su cuenta, así que usalo en una máquina o carpeta de prueba y no se lo des a alguien que no sepa lo que hace.
</details>

<details>
<summary><b>¿Puedo editar los agentes que ya tengo?</b></summary>

Sí, desde **Mis agentes** (o pidiéndole a Claude *"mostrame mis agentes"*). Los tuyos y los del proyecto se editan y se guardan con una copia `.bak` del anterior. Los que vienen en un plugin se pueden ver y copiar como agente tuyo, porque el plugin los pisa cuando se actualiza.
</details>

<details>
<summary><b>¿Cuánto cuesta?</b></summary>

Nada, es gratis y de código abierto (licencia MIT). Lo único que consume es el uso normal de tu plan de Claude cuando le pedís que redacte o arme el agente.
</details>

<details>
<summary><b>¿Qué diferencia hay entre una skill, un plugin y un agente?</b></summary>

- Un **agente** (subagente) es un asistente especializado con sus propias instrucciones y permisos.
- Una **skill** es un manual de trabajo que Claude carga cuando lo necesita. Agent Builder es una skill.
- Un **plugin** es el paquete que trae skills y agentes para instalar fácil. Un **marketplace** es un catálogo de plugins, como este repo.
</details>

<details>
<summary><b>Encontré un error o tengo una idea</b></summary>

¡Genial! Abrí un [issue](https://github.com/DiegoBoni/boninerd-marketplace/issues) contando qué pasó o qué te gustaría. Si te animás al código, mandá un pull request (los tests se corren con `node --test tests/agent-builder.test.js` dentro de la carpeta de la skill).
</details>

---

## 🗂️ Qué hay en este repositorio

```text
.claude-plugin/marketplace.json      el catálogo del marketplace (se llama "boninerd")
plugins/
  agent-builder/
    .claude-plugin/plugin.json       ficha del plugin: nombre, versión y autor
    README.md                        documentación del plugin
    skills/agent-builder/            la skill: instrucciones, scripts, taller visual, plantillas y tests
docs/images/                         las capturas de este README
scripts/
  package-skill.sh                   arma el archivo .skill para subir a mano
  release.sh                         publica una versión nueva
.github/workflows/                   tests automáticos y publicación de versiones
```

<details>
<summary>🧑‍🔧 <b>Para mantenedores: cómo publicar una versión nueva</b></summary>

1. Hacé los cambios en `plugins/<plugin>/` y commitealos.
2. Agregá la entrada `## [X.Y.Z] - AAAA-MM-DD` en [CHANGELOG.md](CHANGELOG.md) y commiteala.
3. Corré `scripts/release.sh X.Y.Z [plugin]`: sube la versión en `plugin.json` y `marketplace.json`, corre los tests, commitea, crea el tag `<plugin>--vX.Y.Z` y pushea.
4. GitHub Actions crea la Release con el `.skill` adjunto, y a quienes lo instalaron desde el marketplace les llega solo.

> ⚠️ Claude detecta las actualizaciones por el número de `version`. Si cambiás el código sin subir la versión, nadie se entera.

**Sumar un plugin nuevo:** creá `plugins/<nombre>/.claude-plugin/plugin.json`, agregalo a `.claude-plugin/marketplace.json` y validá con `claude plugin validate .`.

</details>

---

## English

**BoniNerd Marketplace** is a free, open plugin marketplace for Claude. Its first plugin, **Agent Builder**, lets anyone create, review and validate Claude subagents through a visual, no-code studio built for business teams: plain-language permissions with risk levels, three power levels (Pruned · Moderate · Superagent with full access, plus an explicitly confirmed "no brakes" mode), department templates, connector picker, approval card for IT and a pixel-art critter for every agent. **My agents** lists the agents you already have (user, project and plugin ones) with their power level and risk, and lets you edit them in place, keeping a `.bak` copy of the previous version. The UI and docs are in Spanish; Claude answers in your language.

- **Cowork (recommended, auto-updates):** *Customize → Plugins → add marketplace* → paste `https://github.com/DiegoBoni/boninerd-marketplace` → install **Agent Builder**.
- **Claude Code:** `/plugin marketplace add DiegoBoni/boninerd-marketplace`, then `/plugin install agent-builder@boninerd`. Turn on auto-update under `/plugin` → *Marketplaces*.
- **Claude.ai:** upload the [latest .skill](https://github.com/DiegoBoni/boninerd-marketplace/releases/latest/download/agent-builder.skill) in Settings → Skills.

---

<p align="center">
  Hecho con 🧉 por <b><a href="https://boninerd.com">BoniNerd</a></b><br>
  <a href="https://www.youtube.com/@DiegoBoniNerd">YouTube</a> ·
  <a href="https://www.instagram.com/soydiegoboni">Instagram</a> ·
  <a href="https://www.linkedin.com/in/diegoboni/">LinkedIn</a> ·
  <a href="https://github.com/DiegoBoni">GitHub</a><br>
  <sub>Si te sirvió, dejale una ⭐ al repo: ayuda a que más gente lo encuentre.</sub>
</p>
