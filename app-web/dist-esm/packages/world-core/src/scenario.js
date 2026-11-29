/**
 * Generic scenario (timeline) resolution.
 *
 * This is the heart of the time-travel system. It is deliberately generic:
 * it knows nothing about 2030 or 2050 specifically. Given a building and a
 * scenario id, it folds the building's declarative overrides into a single
 * resolved render state. Renderers consume ONLY the resolved state and never
 * branch on specific years.
 *
 * Add a new year by registering a ScenarioDef + (optionally) overrides. No
 * change to this file or to any renderer is required.
 */
function mergeMaterials(base, patch) {
    const out = {};
    for (const [slot, m] of Object.entries(base ?? {}))
        out[slot] = { ...m };
    for (const [slot, m] of Object.entries(patch ?? {}))
        out[slot] = { ...out[slot], ...m };
    return out;
}
function mergeTransform(base, patch) {
    if (!patch)
        return base;
    return {
        position: patch.position ?? base.position,
        rotation: patch.rotation ?? base.rotation,
        scale: patch.scale ?? base.scale,
    };
}
function resolveObject(o, override) {
    const ov = override?.objects?.[o.id];
    return {
        id: o.id,
        prefab: o.prefab,
        transform: mergeTransform(o.transform, ov?.transform),
        collider: o.collider,
        materials: mergeMaterials(o.materials, ov?.materials),
        interactionIds: o.interactionIds ?? [],
        instanced: Boolean(o.instanced),
        hidden: Boolean(ov?.hidden),
    };
}
/**
 * Fold a building's base definition + the active scenario's override into one
 * resolved, renderer-ready state. Pure function — no side effects, no globals.
 */
export function resolveBuilding(building, scenarioId) {
    const override = (building.overrides ?? []).find((o) => o.scenarioId === scenarioId);
    const disabled = new Set(override?.disableInteractions ?? []);
    return {
        id: building.id,
        name: building.name,
        prefab: override?.assetId ?? building.prefab,
        transform: mergeTransform(building.transform, override?.transform),
        collider: building.collider,
        materials: mergeMaterials(building.materials, override?.materials),
        enterable: Boolean(building.enterable),
        door: building.door,
        hidden: Boolean(override?.hidden),
        storyId: override?.storyId ?? building.storyId,
        interactionIds: building.interactionIds ?? [],
        disabledInteractionIds: disabled,
        objects: (building.objects ?? []).map((o) => resolveObject(o, override)),
        interiorObjects: (building.interior?.objects ?? []).map((o) => resolveObject(o, override)),
    };
}
export function getScenario(manifest, scenarioId) {
    const s = manifest.scenarios.find((x) => x.id === scenarioId);
    if (!s) {
        throw new Error(`Scenario "${scenarioId}" is not registered in district "${manifest.id}". ` +
            `Known: ${manifest.scenarios.map((x) => x.id).join(', ')}`);
    }
    return s;
}
/** Ordered scenario list (by year ascending) for timeline UIs. */
export function orderedScenarios(manifest) {
    return [...manifest.scenarios].sort((a, b) => a.year - b.year);
}
/** The next scenario after the current one, wrapping around. For a "toggle". */
export function nextScenarioId(manifest, currentId) {
    const ordered = orderedScenarios(manifest);
    const idx = ordered.findIndex((s) => s.id === currentId);
    if (idx === -1)
        return ordered[0]?.id ?? currentId;
    return ordered[(idx + 1) % ordered.length].id;
}
//# sourceMappingURL=scenario.js.map