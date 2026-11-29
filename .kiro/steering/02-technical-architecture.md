---
inclusion: always
---

# Technical Architecture — Tomorrow World

## Two tracks, one architecture
- **Track A (`app-web/`)**: self-contained TypeScript + WebGL engine, no npm,
  no build. The verified, runnable prototype.
- **Track B (`app-r3f/`)**: React + Vite + Three.js + React Three Fiber + Drei +
  React Three Rapier + Ecctrl + Zustand. The preferred production path.

Both import the **same** content manifests (`content/`) and the **same** domain
types and schema validation (`packages/world-core/`). The renderer is swappable;
the world is not duplicated.

## Module boundaries (both tracks honor these)
1. **Rendering engine** — draws a scene graph; knows nothing about cafés or years.
2. **Player movement** — input → intended velocity.
3. **Collision / physics** — resolves movement against colliders.
4. **Camera system** — cinematic rig + first-person rig + transitions.
5. **World streaming** — loads/instantiates district manifests on demand.
6. **Scene / environment management** — lighting, sky, atmosphere, props.
7. **Timeline & scenarios** — generic N-year scenario resolution (NOT hardcoded 2).
8. **Interactions** — reusable proximity + prompt + action contracts.
9. **Storytelling / content** — declarative story panels bound to entities.
10. **Audio** — ambient + transition cues, respects reduced-motion/mute.
11. **User interface** — editorial React/DOM layer, presentation only.
12. **Developer tools** — debug panel, gated behind a dev-only control.
13. **Asset registry** — id → asset descriptor, load/error/dispose lifecycle.
14. **Performance & quality** — adaptive quality tiers, FPS metering, culling.

## Hard rules
- Domain logic (`world-core`) must not import React or any renderer.
- No single god-file (`App.tsx` / `World.tsx`) holding all game logic.
- No circular dependencies. No hidden global mutable state; state lives in
  explicit stores with typed selectors.
- The timeline must contain **no hardcoded assumption of exactly two years**.
  Years/scenarios are registered data.
- Interactions must not hardcode café-specific behavior inside the engine.
