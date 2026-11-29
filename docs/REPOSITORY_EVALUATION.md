# Repository & Library Evaluation

_Evaluated before building, per the project brief. This document records which
repositories were inspected, what each provides, which are reused vs.
reference-only, the chosen architecture and why, license obligations, and risks._

> **Environment note that shapes every decision below.** This build ran in a
> sandbox with **no access to npm or any public CDN** (verified: `registry.npmjs.org`,
> `cdn.jsdelivr.net`, `unpkg.com`, `esm.sh` all return HTTP 403/blocked via the
> only available proxy). No `npm install` and no asset downloads are possible here.
> Consequently the preferred pmndrs stack cannot be installed or run **in this
> sandbox**. The response is a **hybrid** (see `README.md`):
> - **Track A** reimplements the needed engine slice in vendored TypeScript so a
>   real, runnable, tested prototype exists today with zero dependencies.
> - **Track B** preserves the preferred stack as source-complete code with pinned
>   versions, to be `npm install`ed on a networked machine.
> Both tracks share `packages/world-core` and `content/`.

## 1. Repositories inspected

| Repository | Role in brief | License | Maintenance | Verdict |
|---|---|---|---|---|
| [pmndrs/react-three-fiber](https://github.com/pmndrs/react-three-fiber) | React renderer for Three.js | MIT | Very active | **Reuse (Track B)** |
| [pmndrs/drei](https://github.com/pmndrs/drei) | R3F helpers (Sky, Environment, loaders, controls) | MIT | Very active | **Reuse (Track B)** |
| [playcanvas/engine](https://github.com/playcanvas/engine) | Standalone WebGL/WebGPU engine | MIT | Very active | **Reference** — strong engine, but pivots us off React; not needed for a one-street slice |
| [pmndrs/ecctrl](https://github.com/pmndrs/ecctrl) | Character controller for R3F + Rapier | MIT | Active | **Reuse selectively (Track B)** — used for the walking controller |
| [pmndrs/react-three-rapier](https://github.com/pmndrs/react-three-rapier) | Rapier physics bindings for R3F | MIT | Active | **Reuse (Track B)** |
| [pmndrs/zustand](https://github.com/pmndrs/zustand) | Minimal state management | MIT | Very active | **Reuse (Track B)**; concept mirrored by a tiny store in Track A |
| [pmndrs/react-postprocessing](https://github.com/pmndrs/react-postprocessing) | Post FX for R3F | MIT | Active | **Reuse (Track B)**, restrained (subtle tone/vignette only) |
| [donmccurdy/glTF-Transform](https://github.com/donmccurdy/glTF-Transform) | glTF optimization (dedup, draco, resize) | MIT | Very active | **Reuse as a build-time asset tool** (not shipped at runtime) |
| [pmndrs/gltfjsx](https://github.com/pmndrs/gltfjsx) | GLTF → R3F JSX component generator | MIT | Active | **Reuse as a dev-time tool** (Track B authoring) |
| [Gaurav-Gosain/city](https://github.com/Gaurav-Gosain/city) | A city visualization | No explicit OSS license found | — | **Reference only** — studied for block/street composition ideas; no code/assets copied |
| [rebollo507/Metropolis](https://github.com/rebollo507/Metropolis) | City implementation | No explicit OSS license found | — | **Reference only** — same caveat |
| [abhishekbhartiyadev-alt/Open-world](https://github.com/abhishekbhartiyadev-alt/Open-world) | Open-world demo | No explicit OSS license found | — | **Reference only** — same caveat |
| [mrdoob/three.js](https://github.com/mrdoob/three.js) | The underlying 3D library | MIT | Very active | Underpins Track B; Track A reimplements only the small slice it needs |

## 2. What each provides (and how we use it)

- **react-three-fiber** — declarative React reconciler for a Three.js scene graph.
  In Track B, the whole scene is authored as components, which fits the brief's
  "adding one building must not touch others" requirement extremely well.
- **drei** — ready-made `<Sky>`, `<Environment>`, `<Gltf>`, `<PointerLockControls>`,
  instancing helpers. Removes large amounts of boilerplate for golden-hour lighting
  and asset loading in Track B.
- **react-three-rapier** + **ecctrl** — capsule character controller with smooth
  acceleration/deceleration and collisions, exactly the movement feel requested.
- **zustand** — the world/timeline/UI stores. Track A mirrors the same store shape
  with a ~60-line dependency-free implementation so the two tracks' state models match.
- **react-postprocessing** — subtle tone mapping + vignette only; the brief forbids
  using bloom to mask weak design.
- **glTF-Transform** + **gltfjsx** — asset pipeline tooling used *at author time*
  (optimize GLBs, generate typed components), not shipped to the browser.
- **playcanvas/engine** — evaluated as an alternative foundation. It is excellent and
  MIT, but adopting it would replace React with PlayCanvas's own scene/entity model,
  contradicting the stated preferred foundation and adding migration risk for no
  benefit at a one-street scale. Kept as **reference**.
- **The three city repos** — studied purely for composition inspiration (block depth,
  setback rhythm, plaza placement). None publish an explicit open-source license, so
  per our steering they are **reference only**: no code and no assets were taken.

## 3. Libraries actually reused

- **Track B (ships these via npm):** three, @react-three/fiber, @react-three/drei,
  @react-three/rapier, ecctrl, zustand, @react-three/postprocessing, plus Vite +
  TypeScript tooling. All **MIT**. Pinned, mutually compatible versions in
  `app-r3f/package.json` (R3F 8 / React 18 / rapier 1 line chosen for stability —
  see §7).
- **Track A (ships zero npm deps):** a vendored, original TypeScript WebGL engine in
  `app-web/engine/`. It reuses *techniques* from Three.js/R3F (scene graph, PBR-ish
  lighting, capsule controller) but no third-party code.
- **Author-time tools (not shipped):** glTF-Transform, gltfjsx.

## 4. Why the selected architecture fits

The brief's dominant requirement is **modular extensibility**: one building's
changes must not ripple. We satisfy this by making the *content* a data layer
(`content/` manifests validated by `packages/world-core`) that is **renderer-agnostic**.
Track A and Track B are two renderers over the same world. This directly proves the
architecture claim: the same manifests drive a from-scratch WebGL engine *and* an R3F
app. If the data model can span two renderers unchanged, it can certainly span new
buildings, years, and districts.

React + R3F (Track B) is the right long-term foundation because declarative scene
composition maps cleanly onto "each building owns its subtree," and the pmndrs
ecosystem supplies physics, controllers, loaders, and post with minimal glue.

## 5. Reference-only projects

`Gaurav-Gosain/city`, `rebollo507/Metropolis`, `abhishekbhartiyadev-alt/Open-world`
— inspiration for urban composition only. No code or assets reused. `playcanvas/engine`
— evaluated as an alternative engine, not adopted.

## 6. License obligations

- **MIT libraries** (all reused pmndrs/three/tooling packages): retain the MIT
  copyright + permission notice when redistributing. Track B does this via
  `node_modules` license files; this repo's `LICENSE` is MIT and compatible.
- **three.js**: MIT, same obligation.
- **Reference-only repos with no explicit license**: default copyright applies —
  we have **no** reuse rights, hence strictly inspiration, documented here.
- **Assets**: see `docs/ASSET_LICENSE_INVENTORY.md`. The prototype ships only
  procedurally-generated geometry authored in-repo (MIT) to avoid any ambiguous
  third-party asset licensing under the offline constraint.

## 7. Compatibility concerns & risks

- **R3F/React/Rapier version matrix (Track B).** R3F 9 pairs with React 19; R3F 8
  pairs with React 18; react-three-rapier v2 needs R3F 9, v1 needs R3F 8. We pin a
  single coherent line in `app-r3f/package.json` and document it there. No alpha
  packages are used (R3F's current `latest` showed a `10.0.0-alpha` tag in registry
  metadata — we deliberately pin the last stable major instead, per the brief).
- **Offline sandbox.** Track B is unverified *here* by necessity; it is written to
  install and run on a networked machine. Track A is the verified artifact.
- **Asset realism ceiling.** Without downloadable PBR assets/HDRIs, Track A's realism
  relies on procedural geometry + analytic lighting. This is a stated limitation
  (see `docs/TEST_RESULTS.md` → Known limitations), not hidden behind post FX.
- **WebGL availability.** Both tracks include a WebGL-unavailable fallback message.

_License facts above were confirmed via web search of each project's published
license metadata. Content was rephrased for compliance with licensing restrictions._
