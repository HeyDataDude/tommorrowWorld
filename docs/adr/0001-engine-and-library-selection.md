# ADR 0001 — Engine and Library Selection

- Status: Accepted
- Date: 2026-11-29

## Context

Tomorrow World needs a foundation that (a) renders a cinematic, believable future
street in the browser, (b) supports first-person walking with collisions, (c) can
transform the same location across an open-ended set of years, and (d) above all is
**modularly extensible** so new buildings/years/districts register through data
without editing the core engine.

The stated preferred foundation is React + TypeScript + Vite + Three.js + React Three
Fiber + Drei + React Three Rapier + Ecctrl + Zustand.

A hard environmental constraint emerged during setup: the build sandbox has **no
access to npm or any CDN** (verified 403 on registry.npmjs.org, jsdelivr, unpkg,
esm.sh). No package can be installed or downloaded here.

## Decision

Adopt a **hybrid two-track architecture over one shared data model**:

1. **Track B (preferred production path):** the exact pmndrs/React/Vite stack, written
   as source-complete, installable code with pinned, mutually-compatible, non-alpha
   versions. This is the long-term foundation.
2. **Track A (verified prototype):** a self-contained, dependency-free TypeScript +
   WebGL engine that runs with no build and no network, so a real, testable artifact
   exists in this environment.
3. Both tracks consume the **same** `content/` manifests and `packages/world-core`
   domain types + schema validation. The renderer is an implementation detail; the
   world is defined once.

## Alternatives considered

- **PlayCanvas engine (MIT).** Excellent standalone WebGL/WebGPU engine. Rejected as
  the primary because it replaces React with its own entity/scene model, contradicting
  the preferred foundation and adding migration cost with no benefit at one-street scale.
- **Track B only (ship preferred stack, skip the from-scratch engine).** Rejected
  because it could not be installed, run, or verified in this environment, conflicting
  with the brief's success criteria ("open it in a browser", "walk", "switch years")
  and its explicit instruction not to invent results.
- **Track A only (from-scratch engine, drop the preferred stack).** Rejected because
  it would abandon the stated foundation and the mature pmndrs ecosystem for the
  long term.

## Consequences

- We genuinely prove the modularity claim: one data model drives two independent
  renderers. Extensibility is demonstrated, not asserted.
- Track A carries a realism ceiling (procedural geometry, analytic lighting, no HDRIs)
  that is documented as a known limitation rather than concealed.
- There is maintenance surface in two renderers. Mitigation: all world *content* and
  *rules* live in `world-core`/`content`, so the duplicated surface is only the thin
  render adapter, not game logic.
- Non-alpha versions are pinned in Track B even though registry metadata advertised an
  alpha `latest` for R3F, per the brief's stability requirement.
