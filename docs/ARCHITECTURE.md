# Architecture — Tomorrow World

## One world, two renderers

The system separates **what the world is** (data + rules) from **how it is drawn**.

```
                    packages/world-core  (framework-agnostic)
                    ├─ types.ts        domain model (WORLD→DISTRICT→…→SCENARIO)
                    ├─ schema.ts       zero-dep validation (fail loudly)
                    ├─ scenario.ts     generic N-year resolver (no "2 years" assumption)
                    ├─ registry.ts     district registration / discovery
                    └─ store.ts        zustand-shaped observable store contract
                               ▲                         ▲
                               │ imports                 │ imports
                 content/  (data, no renderer) ──────────┤
                 ├─ scenarios.ts  tomorrow-district.ts    │
                 └─ buildings/*   props.ts  stories.ts    │
                               ▲                          │
          ┌────────────────────┴───────────┐  ┌──────────┴─────────────────┐
          │ Track A  app-web/ (verified)   │  │ Track B  app-r3f/ (preferred) │
          │ self-contained WebGL engine    │  │ React + R3F + Rapier + Drei    │
          │ engine/* + ui/*  (no npm)      │  │ zustand + postprocessing       │
          └────────────────────────────────┘  └────────────────────────────────┘
```

Both tracks import the identical `content/` manifests and `world-core` logic. The
time-travel resolver, schema, and registry are shared verbatim; only the thin
render adapter differs. This is the concrete proof of the modularity claim: one
data model already drives two independent renderers (see Test A–E).

## Module boundaries (the 14 systems)

| # | System | Track A location | Responsibility |
|---|--------|------------------|----------------|
| 1 | Rendering engine | `app-web/engine/gl.ts` | Compile shader, draw meshes (single + instanced), lighting/fog. Knows no content. |
| 2 | Player movement | `app-web/engine/controller.ts` | Input intent → smoothed velocity. |
| 3 | Collision / physics | `app-web/engine/collision.ts` | AABB world; axis-separated resolve; `findSafe`. |
| 4 | Camera system | `app-web/engine/camera.ts` | Cinematic rig, FP rig, smooth blend transition. |
| 5 | World streaming | `app-web/engine/scene.ts` (`build`) | Instantiate draw-items from a resolved manifest. |
| 6 | Scene / environment | `app-web/engine/scene.ts`, `environment.ts` | Props, ground/road, lighting uniforms from scenario. |
| 7 | Timeline & scenarios | `packages/world-core/scenario.ts` | Generic fold of overrides; ordered years; next/cycle. |
| 8 | Interactions | `app-web/engine/interactions.ts` | Proximity focus + activation by `kind` (reusable). |
| 9 | Storytelling | `content/stories.ts` + `ui/ui.ts` story panel | Declarative cards bound to entities. |
| 10 | Audio | `app-web/engine/audio.ts` | Procedural ambient + transition swell; respects mute. |
| 11 | User interface | `app-web/ui/*` | Editorial DOM layer, presentation only. |
| 12 | Developer tools | `app-web/ui/ui.ts` (dev panel) | Diagnostics, gated behind the backtick key. |
| 13 | Asset registry | `app-web/engine/prefabs.ts` | `prefab key → parts`; load/dispose lifecycle. |
| 14 | Performance & quality | `app-web/engine/app.ts` (`resize`, diag) + instancing | DPR cap by quality tier, FPS meter, culling. |

### Enforced rules (checked by `scripts/check-boundaries.mjs`)
- `world-core` imports no React, no Three.js, no renderer, no UI.
- `content/` imports no renderer and no UI.
- `ui/` never reaches into engine internals (collision/controller/scene/gl/…);
  it talks to the engine through `TomorrowApp`'s public API.
- No engine file exceeds 400 lines (no god-file).

## Data flow for one frame (Track A)

```
requestAnimationFrame
  → Input.sample()                     raw intent (keys/mouse/touch)
  → hotkeys (dev/pause/year/map)       via TomorrowApp public methods
  → phase branch:
      cinematic   → Camera.updateCinematic
      transition  → Camera.updateTransition (continuous, interactive)
      exploring   → Controller.update (collision-resolved) → Camera.updateFirstPerson
                    → InteractionSystem.focused() → store.focusedInteractionPrompt
                    → on E: InteractionSystem.activate(ctx)
  → Scene.update(dt)                   advance year cross-fade
  → toEnvUniforms(scenario)            scenario → light/sky/fog uniforms
  → Scene.render(...)                  opaque then transparent; interior gating
  → throttled diagnostics into store   (fps, draws, camera, assets)
```

The UI never participates in the simulation; it only **subscribes** to the store
and **calls** `TomorrowApp` methods. This keeps domain logic independent of
presentation (steering rule).

## State

A single observable store (`world-store.ts`, same shape in both tracks) holds
`phase`, `districtId`, `scenarioId`, focused prompt, open story, map/dev/pause
flags, inside-building id, settings, and diagnostics. No hidden global mutable
state; every mutation goes through `setState` and notifies subscribers.

## Why this shape scales to the full world
- A new **building** is one data module added to a location's `buildings` array.
- A new **year** is one `ScenarioDef` (+ optional declarative overrides).
- A new **district** is one validated manifest registered in the `DistrictRegistry`.
- None of these require editing the rendering engine, the controller, the camera,
  or any other building. Demonstrated by Tests A–D.
