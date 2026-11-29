---
inclusion: always
---

# Visual Design, Assets, Performance & Definition of Done

## Visual design principles
- Minimalism, cinematic hierarchy, beautiful typography, subtle translucency,
  generous spacing, strong readability, deliberate microinteractions.
- Cohesive architecture and physically plausible materials. Do not use bloom or
  heavy post to conceal weak environmental design.
- Invest the most effort in: the main street, its facades, the café entrance,
  and one convincing interior.

## Asset licensing rules
- Every asset records: source URL, license, attribution requirement, and the
  modifications made. Tracked in `docs/ASSET_LICENSE_INVENTORY.md`.
- City repositories without an explicit open-source license are **reference
  only** — study for inspiration, never copy code or assets.
- Prefer CC0 / MIT. Procedurally generated geometry authored in this repo is
  original work under this repo's MIT license.

## Performance rules
- Target smooth rendering on capable desktops; adaptive quality for weak devices.
- Instancing for repeated props (trees, bollards, lamps). Frustum culling.
  Distance-based activation. Dispose GPU resources on scene teardown.
- Avoid unnecessary re-renders / per-frame allocations in the hot path.
- Provide a performance diagnostic view. Never invent benchmark numbers — report
  measured FPS or state that measurement was unavailable.

## Testing requirements
- Type checking, linting, production build (Track B), manifest/schema validation,
  timeline-state tests, module-boundary checks, browser interaction tests.
- Architecture isolation tests A–E (see `docs/TEST_RESULTS.md`) must demonstrate
  real contract isolation, not merely tidy folders.

## Definition of Done (prototype)
A milestone is done only when ALL hold:
1. The app opens in a browser and renders a real 3D scene.
2. The visitor can walk with collisions.
3. The visitor can enter and exit the café.
4. The visitor can switch 2030 ↔ 2050 and the same location visibly changes.
5. The visitor can examine >= 2 objects and open story panels.
6. The UI looks premium and intentional.
7. No critical console errors on load or core interactions.
8. Quality gates pass (typecheck, lint, validate:manifests, test:timeline,
   check:boundaries).
9. Architecture tests A–E pass.
10. Docs updated: ARCHITECTURE, WORLD_CONTENT_GUIDE, TEST_RESULTS, licenses.
