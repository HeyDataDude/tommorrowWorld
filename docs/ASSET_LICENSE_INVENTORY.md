# Asset License Inventory

The prototype ships **only original, procedurally-generated geometry** authored
in this repository. No third-party 3D models, textures, HDRIs, fonts, or audio
files are bundled. This is a deliberate consequence of the offline build
constraint (no access to asset hosts — see `REPOSITORY_EVALUATION.md`): rather
than ship assets with unverifiable provenance, Track A generates everything in
code, which is unambiguously covered by this repo's MIT license.

## Bundled assets

| Asset | Type | Source | License | Attribution | Modifications |
|-------|------|--------|---------|-------------|---------------|
| All geometry (`app-web/engine/prefabs.ts`, `geometry.ts`) | Procedural meshes (boxes, prisms, cylinders) | Authored in-repo | MIT (this repo) | © Tomorrow World contributors | Original work |
| Lighting / sky / fog | Analytic shader model (`gl.ts`) | Authored in-repo | MIT | — | Original work |
| Ambient + transition audio | Procedural WebAudio oscillators (`audio.ts`) | Authored in-repo | MIT | — | No audio files |
| Typography | CSS system/web-safe font stack (serif + sans fallbacks) | OS-provided fonts | n/a (not bundled) | — | Declared in `styles.css`; no font files shipped |
| District map | Hand-authored inline SVG (`ui/ui.ts`) | Authored in-repo | MIT | — | Original work |

## Third-party **code** libraries (Track B, installed via npm, not in this repo)

These are the libraries Track B depends on. They are **MIT** licensed; when Track
B is installed, their license notices live in `node_modules` and must be retained
on redistribution. See `app-r3f/package.json` for pinned versions.

| Library | License |
|---------|---------|
| three | MIT |
| @react-three/fiber, @react-three/drei, @react-three/rapier, @react-three/postprocessing | MIT |
| ecctrl | MIT |
| zustand | MIT |
| react, react-dom | MIT |
| vite, typescript | MIT / Apache-2.0 (tooling) |

## Recommended real-asset sources (for the production path)

When building off-sandbox, these were evaluated as appropriate sources. Verify
and record each asset's license before shipping:

- Poly Haven (<https://polyhaven.com/>) — CC0 HDRIs, textures, models.
- Kenney (<https://kenney.nl/assets>) — CC0 game assets.
- Quaternius (<https://quaternius.com/>) — CC0 low/mid-poly models.

Process to follow when adding a real asset:
1. Download; record source URL, license, and any attribution requirement here.
2. Optimize with glTF-Transform (dedup, draco, resize) — a build-time step.
3. Note any modifications (scale, material edits, decimation) in this table.
4. Prefer CC0/MIT. Never use assets from the reference-only city repositories
   (no explicit license) — study only, per steering.
