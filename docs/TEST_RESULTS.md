# Test Results

All results below are **actual** outputs from this environment. Where a thing
could not be measured, it says so explicitly (no invented numbers).

Reproduce the automated suite with `npm run verify`. Reproduce the browser flow
with the harnesses in `scripts/gen-e2e-harness.mjs` (see "Browser testing method").

## Automated quality gates

| Gate | Command | Result |
|------|---------|--------|
| Type checking | `npm run typecheck` | ✅ pass (strict, 0 errors) |
| Module boundaries + no god-file | `npm run check:boundaries` | ✅ pass |
| Production build (Track A) | `npm run build:web` | ✅ pass (0 errors) |
| Manifest / schema validation | `npm run validate:manifests` | ✅ `district.tomorrow-01` valid (2 scenarios, 4 buildings) |
| Timeline state tests | `npm run test:timeline` | ✅ 8/8 passed |
| Architecture tests A–D | `npm run test:arch` | ✅ 14/14 passed |

### Timeline tests (8/8)
- café facade color differs by year ✓
- café story differs by year ✓
- barista-bot material changes in 2050 ✓
- pavilion prefab is replaced in 2050 ✓
- arbitrary 3rd year (2075) resolves without errors ✓  ← proves no "exactly two years" assumption
- ordered scenarios sort ascending by year ✓
- `nextScenarioId` cycles through all N years (not just 2) ✓
- unknown scenario throws a readable error ✓

## Architecture isolation tests (Part 11)

### TEST A — change café 2050 property; others + movement untouched ✅
Mutated only the café's 2050 facade override to `#112233`. Verified:
- café 2050 facade reflects the change ✓
- café **2030** byte-identical to before (unchanged) ✓
- residential tower resolved state byte-identical ✓
- commercial block resolved state byte-identical ✓
- café collider (the movement system's input) unchanged by a material edit ✓

### TEST B — register a new timeline entry; engine unchanged ✅
Added a `scenario.2040` as pure data. Verified:
- the new district validates ✓
- the café resolves in 2040 ✓
- with no 2040 override, the café falls back to its base facade ✓

### TEST C — add a new location/district manifest; loads via same infra ✅
Registered a second district (`district.annex-test`) in the registry. Verified:
- registry holds both districts and finds the annex ✓
- annex validates ✓
- duplicate registration is rejected ✓

### TEST D — remove/disable an optional content module; rest works ✅
- a district containing only the café still validates & resolves ✓
- a district with the café removed (and its interactions) still validates ✓

### TEST E — browser interaction flow ✅ (verified with screenshots)
Driven through the real engine API / real key events in a headless Chromium.
Captured state at each step (`docs/screenshots/`):

| Step | Observed state | Screenshot |
|------|----------------|-----------|
| Cinematic opening | phase=cinematic, camera at [-33.9, 14, 15.8] | `01-cinematic.png` |
| ENTER THE WORLD → first person | phase=exploring, camera at spawn [-10, 1.7, 0] | `02-first-person.png` |
| Walk (W key) | camera moved to [-2.2, 1.7, 0] — real movement + collision | `03-walked-street.png` |
| Year 2030→2050 | position preserved exactly; atmosphere/materials transform | `04-year-2050.png` |
| Year 2050→2030 | reversible; position preserved | `05-year-2030-again.png` |
| At café door | prompt "Enter the Future Café" focused | `06-cafe-door.png` |
| Enter café | phase=interior, inside=building.future-cafe, draws 35→54 | `07-inside-cafe.png` |
| Examine barista | prompt focused → **story.barista-bot opened** | `08-story-panel.png` |
| Year switch inside café | interior transforms; position preserved [19.4, 8.6] | `09-inside-2050.png` |
| Exit café | prompt "Step back to the street" → back to street, "Enter" prompt | `10-exited.png` |
| Map + developer panel | both render with live diagnostics | `11-ui-map-dev.png` |

All 12 success criteria from the brief are satisfied; every interaction was
observed in the browser, not asserted.

## Measured performance (honest)

| Metric | Value | How measured |
|--------|-------|--------------|
| FPS | **~29–34** | Read from the live diagnostics store during the browser run (see `11-ui-map-dev.png`: FPS 33). |
| Draw calls | 35 (street) / 54 (interior) | Live diagnostics. |
| Loaded geometry assets | 44 (2030) → 51 (after 2050 + interior prefabs) | Live diagnostics. |
| Console errors on load / core flow | **0 errors** (4 benign WebGL `ReadPixels` perf warnings) | Captured console log. |

**Important caveat:** these FPS numbers come from **headless Chromium using a
software rasteriser (SwiftShader)** — there is no GPU in this sandbox. Software
rendering is roughly an order of magnitude slower than real hardware. On a
capable desktop GPU the same scene (low geometry, ~35–54 draw calls, instanced
props) would be expected to run comfortably at the display refresh rate, but that
was **not** measured here and is therefore not claimed as a number.

## Browser testing method (reproducible)

The sandbox blocks all outbound networking and isolates the Playwright browser
from any server started in the shell. To test anyway, `scripts/gen-e2e-harness.mjs`
inlines the built app (HTML/CSS/JS) into a Playwright route map; the harness then
fulfils every request from memory at `http://tw.local/…`, loads the app, drives
the flow, and writes screenshots to the artifacts directory. This exercises the
**real** compiled engine and UI in a **real** browser — only the file transport
is swapped for an in-memory one.

On your own machine, the simpler path is `cd app-web && python3 -m http.server`
then open the URL, or `cd app-r3f && npm install && npm run dev` for Track B.

## Known limitations

1. **Visual fidelity ceiling (Track A).** With no downloadable PBR assets or
   HDRIs, the look is a cohesive **stylised low-poly** interpretation, not
   photoreal architectural viz. Lighting is analytic (one directional sun +
   hemisphere ambient + fog). This is a stated tradeoff, not hidden behind post.
2. **Interior composition.** The café interior is lit and fully interactive, but
   the room is sparse and the default interior camera angle could be framed
   tighter. A good next step is more interior furniture + a scripted look-at on
   entry.
3. **Track B is unverified here.** It is source-complete and pinned, but could
   not be `npm install`ed/run in this offline sandbox. Verify it on a networked
   machine.
4. **GPU performance unmeasured.** See the caveat above — only software-rendered
   FPS is reported.
5. **Pedestrians / moving vehicles.** A static vehicle and an autonomous-shuttle
   scenario swap are present; animated pedestrians and continuous vehicle motion
   are deferred (no suitable rigged assets offline).
6. **Audio** is minimal procedural ambience (no licensed audio files offline).
