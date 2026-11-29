# TOMORROW WORLD

> Walk through the futures we might build.

An explorable, interactive 3D prototype of **Tomorrow District — Block 01**: one
richly detailed future street you can walk through, enter, interact with, and
travel through time within (2030 ↔ 2050 — and any year you register).

This repository is a **hybrid delivery** with two coordinated tracks that share
**one** data model, type system, and content architecture:

| Track | What | Runs where | Status |
|-------|------|-----------|--------|
| **A — Verified prototype** (`app-web/`) | Self-contained TypeScript + WebGL engine. Zero npm dependencies, zero build step. | Any static server / any modern browser. Verified in this environment with Playwright. | ✅ Runnable & tested here |
| **B — Production path** (`app-r3f/`) | The preferred stack: React + TypeScript + Vite + Three.js + React Three Fiber + Drei + Rapier + Zustand. | Your machine (`npm install && npm run dev`). | 📦 Source-complete, install off-sandbox |

**Why two tracks?** This sandbox has no network access to npm or any CDN (verified:
registry.npmjs.org, jsdelivr, unpkg, esm.sh all return 403). The preferred pmndrs
stack therefore cannot be installed, built, or run *here*. Rather than fake a build
or hand back only a research report, Track A reimplements the needed slice of engine
functionality so you get a **real, runnable, tested** prototype today, while Track B
preserves your exact preferred stack as installable source. Both consume the identical
`content/` manifests and `packages/world-core` types — the architecture is one system.

See [`docs/REPOSITORY_EVALUATION.md`](docs/REPOSITORY_EVALUATION.md) for the full
library evaluation and this decision's rationale.

## Quick start — Track A (works offline, right now)

```bash
# From the repo root. Any static file server works; here are three options.
cd app-web

# Option 1: Node (no install needed if you have Node 18+)
npx --yes serve . -l 5188        # needs network for npx; see Option 2 offline

# Option 2: Python (always offline)
python3 -m http.server 5188

# Option 3: any static host — just serve app-web/ as the web root
```

Then open <http://localhost:5188/>. No build step. No dependencies.

## Quick start — Track B (your machine, with network)

```bash
cd app-r3f
npm install
npm run dev     # Vite dev server, usually http://localhost:5173
```

## Documentation map

- [`docs/REPOSITORY_EVALUATION.md`](docs/REPOSITORY_EVALUATION.md) — libraries inspected, chosen, referenced, licenses, risks.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — module boundaries, data flow, scene lifecycle.
- [`docs/adr/0001-engine-and-library-selection.md`](docs/adr/0001-engine-and-library-selection.md) — the engine decision record.
- [`docs/WORLD_CONTENT_GUIDE.md`](docs/WORLD_CONTENT_GUIDE.md) — how to add a building, change a scenario, register a district or a new year.
- [`docs/ASSET_LICENSE_INVENTORY.md`](docs/ASSET_LICENSE_INVENTORY.md) — every asset, its source, license, attribution, modifications.
- [`docs/TEST_RESULTS.md`](docs/TEST_RESULTS.md) — actual results of architecture tests A–E and browser tests.
- [`.kiro/steering/`](.kiro/steering/) — persistent project governance (vision, standards, boundaries, DoD).

## Controls

| Input | Action |
|-------|--------|
| `W A S D` / Arrows | Move |
| Mouse (pointer locked) | Look |
| `E` | Interact with highlighted point |
| `T` | Toggle timeline (2030 ↔ 2050) |
| `M` | Toggle district map |
| `Esc` | Pause / settings |
| `` ` `` (backtick) | Toggle developer panel |
| Touch | On-screen joystick + drag-look (mobile) |

## License

Code in this repository: MIT (see [`LICENSE`](LICENSE)). Third-party library and asset
licenses are inventoried in `docs/`.
