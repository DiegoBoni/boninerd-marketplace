# BoniNerd Marketplace · Plugins para Claude

[![CI](https://github.com/DiegoBoni/boninerd-marketplace/actions/workflows/ci.yml/badge.svg)](https://github.com/DiegoBoni/boninerd-marketplace/actions/workflows/ci.yml)
[![Última versión](https://img.shields.io/github/v/release/DiegoBoni/boninerd-marketplace?label=%C3%BAltima%20versi%C3%B3n)](https://github.com/DiegoBoni/boninerd-marketplace/releases/latest)
[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-green.svg)](LICENSE)

Skills y agentes para **Claude Code**, **Cowork** y **Claude.ai**, gratis y abiertos.
Instalalos una vez y recibí las actualizaciones automáticamente.

> 🇬🇧 *English summary at the [bottom](#english).*

## Plugins disponibles

| Plugin | Qué hace | Versión |
|---|---|---|
| [**agent-builder**](plugins/agent-builder) · Fábrica de agentes | Crea, revisa y valida subagentes de Claude Code con un estudio visual pensado para equipos de empresa y gente no técnica: plantillas por área, permisos explicados en criollo con nivel de riesgo, conectores MCP, asistencia de Claude para redactar, ficha de aprobación para TI y un validador contra la documentación oficial. | 1.0.0 |

---

## Instalación

### Claude Code (recomendado: se actualiza solo)

Dentro de Claude Code:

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

Reiniciá Claude Code y listo. Probalo pidiendo *"abrí la fábrica de agentes"* o *"armame un agente que revise contratos"*.

### Cowork y Claude.ai (subiendo la skill)

1. Descargá la última versión: **[agent-builder.skill](https://github.com/DiegoBoni/boninerd-marketplace/releases/latest/download/agent-builder.skill)** (el link apunta siempre a la más nueva).
2. Subila en la sección de **Skills** de la configuración de Claude (Cowork: *Personalizar → Skills*).
3. Activala y pedile a Claude que abra la fábrica de agentes.

### Para todo un equipo

Agregá esto al `.claude/settings.json` de tu repositorio: quien abra el proyecto con Claude Code va a ver el marketplace y se le va a ofrecer instalar el plugin.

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

---

## Cómo mantenerte actualizado

| Dónde lo instalaste | Cómo se actualiza |
|---|---|
| **Claude Code** | Activá la actualización automática una vez: `/plugin` → *Marketplaces* → `boninerd` → *Enable auto-update*. Desde ahí, cada vez que abras Claude Code trae la versión nueva. |
| Claude Code (a mano) | `claude plugin marketplace update boninerd` y después `claude plugin update agent-builder@boninerd`. Reiniciá Claude Code. |
| **Cowork / Claude.ai** | Volvé a bajar el [.skill de la última versión](https://github.com/DiegoBoni/boninerd-marketplace/releases/latest/download/agent-builder.skill) y reemplazá la anterior. Para enterarte cuando sale una nueva: en GitHub, **Watch → Custom → Releases**. |

Los cambios de cada versión están en el [CHANGELOG](CHANGELOG.md) y en [Releases](https://github.com/DiegoBoni/boninerd-marketplace/releases).

---

## Privacidad y seguridad

- Los plugins no mandan datos a ningún servidor propio ni traen telemetría.
- **agent-builder** lee tus conectores MCP **solo por nombre y tipo**: nunca claves, URLs, headers, argumentos ni variables de entorno (hay tests que lo verifican).
- El estudio visual es un único HTML sin dependencias; solo pide tipografías a Google Fonts y funciona igual sin ellas.
- Todo el código está acá para que lo revises antes de instalar.

## Estructura del repositorio

```text
.claude-plugin/marketplace.json      catálogo del marketplace (nombre: boninerd)
plugins/
  agent-builder/
    .claude-plugin/plugin.json       manifiesto del plugin (nombre, versión, autor)
    README.md                        documentación del plugin
    skills/agent-builder/            la skill: SKILL.md, scripts, estudio visual, plantillas y tests
scripts/
  package-skill.sh                   arma el .skill para Cowork / Claude.ai
  release.sh                         publica una versión nueva (sube versión, testea, taggea y pushea)
.github/workflows/
  ci.yml                             tests, manifiestos y estudio sin drift en cada push / PR
  release.yml                        al pushear un tag <plugin>--vX.Y.Z crea la Release con el .skill adjunto
```

## Contribuir

¿Encontraste un error o tenés una idea? Abrí un [issue](https://github.com/DiegoBoni/boninerd-marketplace/issues).
Para proponer cambios: hacé un fork, corré los tests (`cd plugins/agent-builder/skills/agent-builder && node --test tests/agent-builder.test.js`) y mandá un pull request.

<details>
<summary>Para mantenedores: cómo publicar una versión nueva</summary>

1. Hacé los cambios en `plugins/<plugin>/` y commitealos.
2. Agregá la entrada `## [X.Y.Z] - AAAA-MM-DD` en [CHANGELOG.md](CHANGELOG.md) y commiteala.
3. Corré `scripts/release.sh X.Y.Z [plugin]`: sube la versión en `plugin.json` y `marketplace.json`, corre los tests, commitea, crea el tag `<plugin>--vX.Y.Z` y pushea.
4. GitHub Actions crea la Release con el `.skill` adjunto. Los que tienen auto-update en Claude Code la reciben solos.

> Claude Code detecta las actualizaciones por el campo `version`: si cambiás el código sin subir la versión, no se entera.

**Sumar un plugin nuevo:** creá `plugins/<nombre>/.claude-plugin/plugin.json`, agregalo a `.claude-plugin/marketplace.json` y validá con `claude plugin validate .`.

</details>

---

## English

**BoniNerd Marketplace** is a free, open Claude Code plugin marketplace. Its first plugin, **agent-builder**, creates, reviews and validates Claude Code subagents through a visual, no-code studio designed for business teams (the UI and docs are in Spanish; Claude answers in your language).

```text
/plugin marketplace add DiegoBoni/boninerd-marketplace
/plugin install agent-builder@boninerd
```

Enable auto-update under `/plugin` → *Marketplaces* → `boninerd`. For Claude.ai / Cowork, upload the [latest .skill](https://github.com/DiegoBoni/boninerd-marketplace/releases/latest/download/agent-builder.skill).

---

Un desarrollo de **[BoniNerd](https://boninerd.com)** · [YouTube](https://www.youtube.com/@DiegoBoniNerd) · [Instagram](https://www.instagram.com/soydiegoboni) · [LinkedIn](https://www.linkedin.com/in/diegoboni/) · Licencia [MIT](LICENSE)
