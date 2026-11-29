---
inclusion: always
---

# Coding Standards

## Language
- TypeScript everywhere, `strict: true`. No `any` in committed code except at
  clearly-commented interop boundaries.
- ES modules. Track A uses native browser ESM via an import map; Track B uses
  Vite/ESM. No CommonJS in source.

## Structure
- One responsibility per module. Files over ~300 lines are a smell — split.
- Domain types and schema validation live in `packages/world-core/` and are
  framework-agnostic.
- Presentation (DOM/React) never contains simulation or content logic.

## Naming & IDs
- Every world entity (district, location, building, interior, object,
  interaction, story, scenario) has a stable unique string id.
- IDs are namespaced: `district.tomorrow-01`, `building.future-cafe`,
  `object.future-cafe.barista-bot`, `scenario.2050`.

## Validation
- All manifests pass schema validation at load time (`world-core/schema`).
  Invalid manifests fail loudly with a readable error, never silently.

## Quality gates (see `scripts/`)
- `typecheck`, `lint`, `validate:manifests`, `test:timeline`,
  `check:boundaries` must pass before a milestone is considered done.
