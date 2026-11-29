/**
 * Dependency-free schema validation for world manifests.
 *
 * We intentionally avoid a third-party validator (zod/ajv) so `world-core`
 * stays zero-dependency and runs identically in Track A (no npm) and Track B.
 * The validators return a list of human-readable problems; an empty list means
 * valid. Loaders MUST fail loudly on any problem.
 */
function isVec3(v) {
    return (Array.isArray(v) &&
        v.length === 3 &&
        v.every((n) => typeof n === 'number' && Number.isFinite(n)));
}
function isHex(v) {
    return typeof v === 'string' && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v);
}
function checkTransform(t, path, out) {
    if (!t)
        return;
    if (!isVec3(t.position))
        out.push({ path: `${path}.position`, message: 'must be [x,y,z]' });
    if (!isVec3(t.rotation))
        out.push({ path: `${path}.rotation`, message: 'must be [x,y,z]' });
    if (!isVec3(t.scale))
        out.push({ path: `${path}.scale`, message: 'must be [x,y,z]' });
}
function checkObject(o, path, out, ids) {
    if (!o.id)
        out.push({ path, message: 'object missing id' });
    else
        registerId(o.id, path, out, ids);
    if (!o.prefab)
        out.push({ path: `${path}.prefab`, message: 'object missing prefab' });
    checkTransform(o.transform, `${path}.transform`, out);
}
function registerId(id, path, out, ids) {
    if (ids.has(id))
        out.push({ path, message: `duplicate id "${id}"` });
    ids.add(id);
}
/**
 * Validate a full district manifest. Returns [] when valid.
 * Checks: required fields, id uniqueness, vec3 shapes, hex colors, and
 * referential integrity (overrides/interactions/stories/default scenario all
 * point at ids that exist).
 */
export function validateDistrict(m) {
    const out = [];
    const ids = new Set();
    if (!m.id)
        out.push({ path: 'id', message: 'district missing id' });
    if (!m.name)
        out.push({ path: 'name', message: 'district missing name' });
    if (!Array.isArray(m.scenarios) || m.scenarios.length === 0) {
        out.push({ path: 'scenarios', message: 'district must declare >= 1 scenario' });
    }
    const scenarioIds = new Set();
    (m.scenarios ?? []).forEach((s, i) => {
        const p = `scenarios[${i}]`;
        if (!s.id)
            out.push({ path: p, message: 'scenario missing id' });
        else {
            if (scenarioIds.has(s.id))
                out.push({ path: p, message: `duplicate scenario "${s.id}"` });
            scenarioIds.add(s.id);
        }
        if (typeof s.year !== 'number')
            out.push({ path: `${p}.year`, message: 'year must be a number' });
        const e = s.environment;
        if (!e)
            out.push({ path: `${p}.environment`, message: 'missing environment' });
        else {
            for (const k of ['sunColor', 'skyTop', 'skyHorizon', 'groundColor', 'fogColor']) {
                if (!isHex(e[k]))
                    out.push({ path: `${p}.environment.${k}`, message: 'must be a hex color' });
            }
        }
    });
    if (m.defaultScenarioId && !scenarioIds.has(m.defaultScenarioId)) {
        out.push({ path: 'defaultScenarioId', message: `unknown scenario "${m.defaultScenarioId}"` });
    }
    const interactionIds = new Set((m.interactions ?? []).map((x) => x.id));
    const storyIds = new Set((m.stories ?? []).map((x) => x.id));
    (m.interactions ?? []).forEach((it, i) => {
        const p = `interactions[${i}]`;
        if (!it.id)
            out.push({ path: p, message: 'interaction missing id' });
        if (!isVec3(it.position))
            out.push({ path: `${p}.position`, message: 'must be [x,y,z]' });
        if (typeof it.radius !== 'number' || it.radius <= 0)
            out.push({ path: `${p}.radius`, message: 'radius must be > 0' });
        if (it.storyId && !storyIds.has(it.storyId))
            out.push({ path: `${p}.storyId`, message: `unknown story "${it.storyId}"` });
    });
    (m.stories ?? []).forEach((s, i) => {
        const p = `stories[${i}]`;
        if (!s.id)
            out.push({ path: p, message: 'story missing id' });
        if (!s.title)
            out.push({ path: `${p}.title`, message: 'story missing title' });
        if (!Array.isArray(s.cards) || s.cards.length === 0)
            out.push({ path: `${p}.cards`, message: 'story needs >= 1 card' });
    });
    (m.locations ?? []).forEach((loc, li) => {
        const lp = `locations[${li}]`;
        if (!loc.id)
            out.push({ path: lp, message: 'location missing id' });
        else
            registerId(loc.id, lp, out, ids);
        checkTransform(loc.spawn, `${lp}.spawn`, out);
        (loc.props ?? []).forEach((o, oi) => checkObject(o, `${lp}.props[${oi}]`, out, ids));
        (loc.buildings ?? []).forEach((b, bi) => {
            const bp = `${lp}.buildings[${bi}]`;
            if (!b.id)
                out.push({ path: bp, message: 'building missing id' });
            else
                registerId(b.id, bp, out, ids);
            if (!b.prefab)
                out.push({ path: `${bp}.prefab`, message: 'building missing prefab' });
            checkTransform(b.transform, `${bp}.transform`, out);
            if (b.storyId && !storyIds.has(b.storyId))
                out.push({ path: `${bp}.storyId`, message: `unknown story "${b.storyId}"` });
            (b.interactionIds ?? []).forEach((id) => {
                if (!interactionIds.has(id))
                    out.push({ path: `${bp}.interactionIds`, message: `unknown interaction "${id}"` });
            });
            (b.objects ?? []).forEach((o, oi) => checkObject(o, `${bp}.objects[${oi}]`, out, ids));
            (b.interior?.objects ?? []).forEach((o, oi) => checkObject(o, `${bp}.interior.objects[${oi}]`, out, ids));
            (b.overrides ?? []).forEach((ov, oi) => {
                const op = `${bp}.overrides[${oi}]`;
                if (!ov.scenarioId)
                    out.push({ path: op, message: 'override missing scenarioId' });
                else if (!scenarioIds.has(ov.scenarioId))
                    out.push({ path: `${op}.scenarioId`, message: `unknown scenario "${ov.scenarioId}"` });
                if (ov.storyId && !storyIds.has(ov.storyId))
                    out.push({ path: `${op}.storyId`, message: `unknown story "${ov.storyId}"` });
                (ov.disableInteractions ?? []).forEach((id) => {
                    if (!interactionIds.has(id))
                        out.push({ path: `${op}.disableInteractions`, message: `unknown interaction "${id}"` });
                });
            });
        });
    });
    return out;
}
/** Throws a readable error if the manifest is invalid; returns it if valid. */
export function assertValidDistrict(m) {
    const issues = validateDistrict(m);
    if (issues.length > 0) {
        const lines = issues.map((i) => `  • ${i.path}: ${i.message}`).join('\n');
        throw new Error(`Invalid district manifest "${m.id}":\n${lines}`);
    }
    return m;
}
//# sourceMappingURL=schema.js.map