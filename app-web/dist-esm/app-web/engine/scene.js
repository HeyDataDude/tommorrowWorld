import { resolveBuilding, getScenario } from '../../packages/world-core/src/index.js';
import { buildPrefab, hasPrefab } from './prefabs.js';
import { CollisionWorld } from './collision.js';
import { compose, hexToRgb, lerp, mat4 } from './math.js';
function patchToMat(base, patch) {
    const color = patch?.color ?? base.color;
    const emissive = patch?.emissive ?? base.emissive ?? '#000000';
    return {
        baseColor: hexToRgb(color),
        emissive: hexToRgb(emissive),
        emissiveIntensity: patch?.emissiveIntensity ?? base.emissiveIntensity ?? 0,
        roughness: patch?.roughness ?? base.roughness ?? 0.8,
        metalness: patch?.metalness ?? base.metalness ?? 0.0,
        opacity: patch?.opacity ?? base.opacity ?? 1.0,
    };
}
function modelOf(t) {
    const m = mat4();
    return compose(m, t.position, t.rotation[1], t.scale);
}
export class Scene {
    renderer;
    items = [];
    instanced = [];
    geomCache = new Map();
    collision = new CollisionWorld();
    transitionT = 1; // 1 = settled
    transitionDuration = 0.9;
    loadedAssetCount = 0;
    constructor(renderer) {
        this.renderer = renderer;
    }
    /** Build ground/road/sidewalk/plaza base (shared across scenarios). */
    buildGround() {
        for (const key of ['ground', 'road', 'sidewalk', 'plaza']) {
            for (const part of buildPrefab(key)) {
                this.items.push({
                    geo: this.geoFor(key, part),
                    model: mat4(),
                    mat: patchToMat(part.base),
                    transparent: (part.base.opacity ?? 1) < 1,
                    group: 'street',
                    ownerId: key,
                });
            }
        }
    }
    geoFor(prefabKey, part) {
        const cacheKey = `${prefabKey}:${part.slot}:${part.vertices.length}`;
        let arr = this.geomCache.get(cacheKey);
        if (!arr) {
            const g = this.renderer.createGeometry(part.vertices);
            arr = [g];
            this.geomCache.set(cacheKey, arr);
            this.loadedAssetCount++;
        }
        return arr[0];
    }
    /**
     * Build the whole scene for a scenario. If `fromScenarioId` is given, the
     * new materials are set as cross-fade targets and the transition animates.
     */
    build(manifest, scenarioId, fromScenarioId) {
        this.teardown();
        this.buildGround();
        getScenario(manifest, scenarioId); // validates scenario exists
        const location = manifest.locations[0];
        // Buildings.
        for (const b of location.buildings) {
            const resolved = resolveBuilding(b, scenarioId);
            const prev = fromScenarioId ? resolveBuilding(b, fromScenarioId) : undefined;
            this.addBuilding(resolved, prev);
        }
        // Props. Repeated props (instanced:true) are batched per (prefab, slot)
        // into GPU instance buffers; unique props are drawn individually.
        const instGroups = new Map();
        for (const p of location.props ?? []) {
            if (p.collider?.kind === 'box') {
                this.collision.addBox(p.id, p.transform.position, p.collider.half);
            }
            if (p.instanced) {
                const list = instGroups.get(p.prefab) ?? [];
                list.push(modelOf(p.transform));
                instGroups.set(p.prefab, list);
            }
            else {
                this.addObject(toResolved(p), 'street');
            }
        }
        for (const [prefab, matrices] of instGroups) {
            this.addInstancedGroup(prefab, matrices);
        }
        this.transitionT = fromScenarioId ? 0 : 1;
    }
    addBuilding(b, prev) {
        if (b.hidden) {
            // still may need nothing; skip rendering & collider
        }
        else {
            if (hasPrefab(b.prefab)) {
                for (const part of buildPrefab(b.prefab)) {
                    const patch = b.materials[part.slot];
                    const prevPatch = prev && b.prefab === prev.prefab ? prev.materials[part.slot] : undefined;
                    this.items.push({
                        geo: this.geoFor(b.prefab, part),
                        model: modelOf(b.transform),
                        mat: prev ? patchToMat(part.base, prevPatch) : patchToMat(part.base, patch),
                        targetMat: prev ? patchToMat(part.base, patch) : undefined,
                        transparent: (patch?.opacity ?? part.base.opacity ?? 1) < 1,
                        group: 'street',
                        ownerId: b.id,
                    });
                }
            }
            if (b.collider?.kind === 'box') {
                this.collision.addBox(b.id, b.transform.position, b.collider.half);
            }
        }
        // Interior objects (hidden until entered).
        for (const o of b.interiorObjects)
            this.addObject(o, 'interior');
    }
    /** Batch a repeated prop into one instanced draw per prefab part/slot. */
    addInstancedGroup(prefab, matrices) {
        if (!hasPrefab(prefab) || matrices.length === 0)
            return;
        // Flatten model matrices into one buffer, reused by every part of the prefab.
        const flat = new Float32Array(matrices.length * 16);
        matrices.forEach((m, i) => flat.set(m, i * 16));
        for (const part of buildPrefab(prefab)) {
            const geo = this.geoFor(`inst:${prefab}`, part);
            this.renderer.setInstances(geo, flat, matrices.length);
            this.instanced.push({
                geo,
                mat: patchToMat(part.base),
                transparent: (part.base.opacity ?? 1) < 1,
            });
        }
    }
    addObject(o, group) {
        if (o.hidden || !hasPrefab(o.prefab))
            return;
        for (const part of buildPrefab(o.prefab)) {
            const patch = o.materials[part.slot];
            this.items.push({
                geo: this.geoFor(o.prefab, part),
                model: modelOf(o.transform),
                mat: patchToMat(part.base, patch),
                transparent: (patch?.opacity ?? part.base.opacity ?? 1) < 1,
                group,
                ownerId: o.id,
            });
        }
    }
    /** Advance year cross-fade. */
    update(dt) {
        if (this.transitionT < 1) {
            this.transitionT = Math.min(1, this.transitionT + dt / this.transitionDuration);
            for (const it of this.items) {
                if (!it.targetMat)
                    continue;
                it.mat = blendMat(it.mat, it.targetMat, this.transitionT);
            }
            if (this.transitionT >= 1)
                for (const it of this.items)
                    it.targetMat = undefined;
        }
    }
    get transitioning() { return this.transitionT < 1; }
    /** Draw everything for the current group (street or interior+street shell). */
    render(renderCtx) {
        this.renderer.beginFrame(renderCtx.width, renderCtx.height, renderCtx.view, renderCtx.proj, renderCtx.camPos, renderCtx.env);
        let draws = 0;
        // opaque first, then transparent
        const opaque = this.items.filter((i) => !i.transparent);
        const trans = this.items.filter((i) => i.transparent);
        for (const it of [...opaque, ...trans]) {
            if (it.group === 'interior' && !renderCtx.showInterior)
                continue;
            this.renderer.drawMesh(it.geo, it.model, it.mat);
            draws++;
        }
        for (const inst of this.instanced) {
            this.renderer.drawInstanced(inst.geo, inst.mat);
            draws++;
        }
        return draws;
    }
    teardown() {
        this.items = [];
        this.instanced = [];
        this.collision.clear();
        // geometry cache is reused across rebuilds; dispose only on full dispose()
    }
    dispose() {
        this.teardown();
        this.renderer.disposeAll();
        this.geomCache.clear();
        this.loadedAssetCount = 0;
    }
}
function blendMat(a, b, t) {
    const l3 = (x, y) => [lerp(x[0], y[0], t), lerp(x[1], y[1], t), lerp(x[2], y[2], t)];
    return {
        baseColor: l3(a.baseColor, b.baseColor),
        emissive: l3(a.emissive, b.emissive),
        emissiveIntensity: lerp(a.emissiveIntensity, b.emissiveIntensity, t),
        roughness: lerp(a.roughness, b.roughness, t),
        metalness: lerp(a.metalness, b.metalness, t),
        opacity: lerp(a.opacity, b.opacity, t),
    };
}
/** Wrap a raw WorldObject-ish prop into a ResolvedObject for uniform handling. */
function toResolved(o) {
    return {
        id: o.id,
        prefab: o.prefab,
        transform: o.transform,
        collider: o.collider ?? { kind: 'none' },
        materials: o.materials ?? {},
        interactionIds: [],
        instanced: Boolean(o.instanced),
        hidden: false,
    };
}
//# sourceMappingURL=scene.js.map