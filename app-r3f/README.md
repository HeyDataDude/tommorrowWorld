# Track B — R3F production path

The preferred stack: **React + TypeScript + Vite + Three.js + React Three Fiber +
Drei + React Three Rapier + Ecctrl + Zustand**. This track shares the repository's
`content/` manifests and `packages/world-core` logic with Track A through Vite
aliases (`@content`, `@world-core`) — it is the *same world*, a *different renderer*.

## Run

```bash
cd app-r3f
npm install     # requires network access to npm (not available in the build sandbox)
npm run dev     # http://localhost:5173
```

## Why it isn't verified in this repo's CI run

The build environment has no npm/CDN access (see `../docs/REPOSITORY_EVALUATION.md`),
so these dependencies could not be installed, and this track could not be built,
run, or screenshotted here. It is provided as source-complete, version-pinned code
to run on a networked machine. Track A (`../app-web`) is the verified, runnable
artifact.

## Version pinning

`package.json` pins the stable **React 18 / R3F 8 / @react-three/rapier 1** line —
mutually compatible and non-alpha, per the brief. The alternative stable line is
React 19 / R3F 9 / rapier 2; if you prefer it, bump all four together (R3F 9 pairs
with React 19; rapier v2 needs R3F 9). Do not mix lines.

## Parity and scope notes (honest)

- `Building.tsx` uses the **shared** `resolveBuilding()` from `world-core`, so the
  2030↔2050 transformation, prefab replacement, and per-slot material overrides
  behave identically to Track A.
- Prefabs here are primitive-composed for offline parity with Track A. In a real
  production build, replace `scene/prefabs.tsx` entries with `<Gltf>` components
  authored from licensed GLB assets via `gltfjsx` (see `docs/ASSET_LICENSE_INVENTORY.md`).
- `Player.tsx` wires Ecctrl for movement + the shared proximity interaction focus.
  Enter/exit building routing and the interior collider swap (present and tested in
  Track A's `TomorrowApp`) are the remaining pieces to port into an R3F effect;
  they follow the same contract and are a small, well-scoped addition.
- The `ecctrl` `EcctrlAnimation` usage is a placeholder (no character GLB); for a
  first-person camera you can omit it and keep the invisible capsule body.
