/**
 * TomorrowApp — the engine orchestrator for Track A.
 *
 * Owns and wires the subsystems (renderer, scene, camera, controller, input,
 * interactions, store) and runs the frame loop. It exposes a small imperative
 * API the UI layer calls (enterWorld, setScenario, openStory, etc.) and the
 * store the UI subscribes to. It contains NO café-specific logic and NO
 * hardcoded year assumptions — everything flows through the content model.
 */
import { getScenario, orderedScenarios, nextScenarioId, } from '../../packages/world-core/src/index.js';
import { Renderer } from './gl.js';
import { Scene } from './scene.js';
import { Camera } from './camera.js';
import { Controller } from './controller.js';
import { Input } from './input.js';
import { InteractionSystem } from './interactions.js';
import { toEnvUniforms } from './environment.js';
import { createWorldStore } from './world-store.js';
export class TomorrowApp {
    canvas;
    store;
    renderer;
    scene;
    camera = new Camera();
    input;
    controller;
    interactions = new InteractionSystem();
    manifest;
    last = performance.now();
    raf = 0;
    fpsAccum = 0;
    fpsFrames = 0;
    running = false;
    constructor(canvas, manifest) {
        this.canvas = canvas;
        this.manifest = manifest;
        this.renderer = new Renderer(canvas);
        this.scene = new Scene(this.renderer);
        this.input = new Input(canvas);
        this.controller = new Controller(this.scene.collision);
        this.store = createWorldStore({
            districtId: manifest.id,
            scenarioId: manifest.defaultScenarioId,
        });
        this.input.setPointerLockEnabled(false); // locked only in first-person
        this.bindInteractionOwners();
    }
    /** Bind enter/exit interactions to their owning building + spawn point. */
    bindInteractionOwners() {
        for (const loc of this.manifest.locations) {
            for (const b of loc.buildings) {
                if (b.enterable && b.door) {
                    for (const id of b.interactionIds ?? []) {
                        const def = this.manifest.interactions.find((i) => i.id === id);
                        if (def?.kind === 'enter') {
                            this.interactions.bindOwner(id, { buildingId: b.id, spawn: b.door.interiorSpawn });
                        }
                    }
                }
            }
        }
    }
    start() {
        this.store.setState({ diag: { ...this.store.getState().diag, sceneState: 'loading' } });
        this.rebuildScene();
        this.resize();
        addEventListener('resize', this.resize);
        this.running = true;
        this.last = performance.now();
        this.loop();
        this.store.setState((s) => ({ diag: { ...s.diag, sceneState: 'ready' } }));
    }
    rebuildScene(from) {
        const s = this.store.getState();
        this.scene.build(this.manifest, s.scenarioId, from);
        // If we're currently inside a building, keep its exterior collider removed
        // so a year change doesn't trap the visitor behind its freshly-rebuilt wall.
        if (s.insideBuildingId)
            this.scene.collision.remove(s.insideBuildingId);
        this.refreshActiveInteractions();
        this.store.setState((st) => ({ diag: { ...st.diag, loadedAssets: this.scene.loadedAssetCount } }));
    }
    /** Active interactions depend on scenario (disabled list) and inside/outside. */
    refreshActiveInteractions() {
        const s = this.store.getState();
        const inside = s.insideBuildingId;
        const all = this.manifest.interactions;
        // Collect disabled-by-scenario ids from building overrides.
        const disabled = new Set();
        for (const loc of this.manifest.locations) {
            for (const b of loc.buildings) {
                const ov = (b.overrides ?? []).find((o) => o.scenarioId === s.scenarioId);
                for (const id of ov?.disableInteractions ?? [])
                    disabled.add(id);
            }
        }
        let active;
        if (inside) {
            // Show only the interactions the entered building declares (its inspects,
            // story, and exit). This is data-driven: it reads the building manifest.
            const b = this.manifest.locations
                .flatMap((l) => l.buildings)
                .find((x) => x.id === inside);
            const ids = new Set(b?.interactionIds ?? []);
            active = all.filter((i) => ids.has(i.id) && i.kind !== 'enter');
        }
        else {
            // Outside: everything except exit interactions.
            active = all.filter((i) => i.kind !== 'exit');
        }
        this.interactions.setActive(active);
        this.interactions.setDisabled(disabled);
    }
    // ---- Public API called by the UI -----------------------------------------
    enterWorld() {
        if (this.store.getState().phase !== 'cinematic')
            return;
        const spawn = this.manifest.locations[0].spawn;
        this.controller.reset(spawn.position, spawn.rotation[1]);
        const eye = this.controller.eye;
        const yaw = this.controller.yaw;
        const fwd = [eye[0] + Math.sin(yaw), eye[1], eye[2] + Math.cos(yaw)];
        this.store.setState({ phase: 'transition' });
        this.camera.beginTransition(eye, fwd, 1.8, () => {
            this.store.setState({ phase: 'exploring' });
            this.input.setPointerLockEnabled(true);
        });
    }
    returnToCinematic() {
        this.input.setPointerLockEnabled(false);
        this.input.exitLock();
        this.camera.resetCinematic();
        this.store.setState({ phase: 'cinematic', insideBuildingId: null, openStoryId: null, paused: false, mapOpen: false });
        this.refreshActiveInteractions();
    }
    toggleScenario() {
        const s = this.store.getState();
        const next = nextScenarioId(this.manifest, s.scenarioId);
        this.setScenario(next);
    }
    setScenario(scenarioId) {
        const s = this.store.getState();
        if (scenarioId === s.scenarioId)
            return;
        getScenario(this.manifest, scenarioId); // throws if unregistered
        const from = s.scenarioId;
        this.store.setState({ scenarioId });
        this.rebuildScene(from);
        // If the player's spot is now blocked (e.g. a replaced building), relocate.
        if (s.phase === 'exploring' || s.phase === 'interior') {
            this.controller.placeSafe(this.controller.position);
        }
    }
    openStory(storyId) {
        this.store.setState({ openStoryId: storyId });
        this.input.setPointerLockEnabled(false);
        this.input.exitLock();
    }
    closeStory() {
        this.store.setState({ openStoryId: null });
        const s = this.store.getState();
        if (s.phase === 'exploring' || s.phase === 'interior')
            this.input.setPointerLockEnabled(true);
    }
    toggleMap() { this.store.setState((s) => ({ mapOpen: !s.mapOpen })); }
    toggleDev() { this.store.setState((s) => ({ devOpen: !s.devOpen })); }
    togglePause() {
        this.store.setState((s) => ({ paused: !s.paused }));
        const s = this.store.getState();
        this.input.setPointerLockEnabled(!s.paused && (s.phase === 'exploring' || s.phase === 'interior'));
        if (s.paused)
            this.input.exitLock();
    }
    setQuality(q) {
        this.store.setState((s) => ({ settings: { ...s.settings, quality: q } }));
        this.resize();
    }
    setSetting(key, value) {
        this.store.setState((s) => ({ settings: { ...s.settings, [key]: value } }));
    }
    /** Expose touch control wiring to the UI. */
    get touch() {
        return {
            move: (x, z) => this.input.setTouchMove(x, z),
            look: (dy, dp) => this.input.addTouchLook(dy, dp),
            fire: (name) => this.input.fireTouchEdge(name),
            isTouch: this.input.isTouch,
        };
    }
    interactionContext() {
        return {
            openStory: (id) => this.openStory(id),
            enterBuilding: (id, spawn) => {
                // Remove the building's exterior shell collider so the visitor can move
                // freely inside the room (it's re-added on exit).
                this.scene.collision.remove(id);
                this.controller.reset([spawn[0], 0, spawn[2]], 0); // face +z into the room
                this.store.setState({ phase: 'interior', insideBuildingId: id });
                this.refreshActiveInteractions();
            },
            exitBuilding: () => {
                const b = this.manifest.locations[0].buildings.find((x) => x.id === this.store.getState().insideBuildingId);
                const door = b?.door;
                // Place the visitor just OUTSIDE the door on the street side, then
                // restore the exterior collider.
                if (door)
                    this.controller.reset([door.position[0], 0, door.position[2] - 1.6], Math.PI);
                if (b?.collider?.kind === 'box') {
                    this.scene.collision.addBox(b.id, b.transform.position, b.collider.half);
                }
                this.controller.placeSafe(this.controller.position);
                this.store.setState({ phase: 'exploring', insideBuildingId: null });
                this.refreshActiveInteractions();
            },
            custom: () => { },
        };
    }
    // ---- Frame loop -----------------------------------------------------------
    resize = () => {
        const dpiCap = this.store.getState().settings.quality === 'low' ? 1 : this.store.getState().settings.quality === 'medium' ? 1.5 : 2;
        const dpr = Math.min(window.devicePixelRatio || 1, dpiCap);
        const w = Math.floor(this.canvas.clientWidth * dpr);
        const h = Math.floor(this.canvas.clientHeight * dpr);
        if (this.canvas.width !== w || this.canvas.height !== h) {
            this.canvas.width = w;
            this.canvas.height = h;
        }
        this.camera.setPerspective(w / Math.max(1, h));
    };
    loop = () => {
        if (!this.running)
            return;
        const now = performance.now();
        let dt = (now - this.last) / 1000;
        this.last = now;
        dt = Math.min(dt, 0.05); // clamp spikes
        const s = this.store.getState();
        const input = this.input.sample();
        // Global hotkeys (work in any phase that makes sense).
        if (input.toggleDev)
            this.toggleDev();
        if (s.phase === 'exploring' || s.phase === 'interior') {
            if (input.pause)
                this.togglePause();
            if (!s.paused && !s.openStoryId) {
                if (input.toggleYear)
                    this.toggleScenario();
                if (input.toggleMap)
                    this.toggleMap();
            }
        }
        // Camera / movement by phase.
        if (s.phase === 'cinematic') {
            this.camera.updateCinematic(dt);
        }
        else if (s.phase === 'transition') {
            this.camera.updateTransition(dt);
        }
        else if (!s.paused && !s.openStoryId) {
            this.controller.update(input, dt);
            this.camera.updateFirstPerson(this.controller.eye, this.controller.yaw, this.controller.pitch);
            // Interaction focus + activation.
            const focus = this.interactions.focused(this.controller.eye);
            const prompt = focus ? focus.prompt : null;
            if (prompt !== s.focusedInteractionPrompt)
                this.store.setState({ focusedInteractionPrompt: prompt });
            if (focus && input.interact)
                this.interactions.activate(focus, this.interactionContext());
        }
        else {
            // paused or reading: keep camera where it is
            this.camera.updateFirstPerson(this.controller.eye, this.controller.yaw, this.controller.pitch);
        }
        this.scene.update(dt);
        // Render.
        const scenario = getScenario(this.manifest, s.scenarioId);
        const env = toEnvUniforms(scenario.environment);
        if (s.phase === 'interior') {
            // Lift interior readability: warmer, brighter fill and no fog indoors.
            env.skyColor = [env.skyColor[0] * 1.6 + 0.25, env.skyColor[1] * 1.6 + 0.22, env.skyColor[2] * 1.5 + 0.18];
            env.groundColor = [env.groundColor[0] + 0.18, env.groundColor[1] + 0.16, env.groundColor[2] + 0.13];
            env.sunIntensity *= 0.6;
            env.fogDensity = 0;
        }
        const draws = this.scene.render({
            width: this.canvas.width, height: this.canvas.height,
            view: this.camera.view, proj: this.camera.proj, camPos: this.camera.position,
            env, showInterior: s.phase === 'interior',
        });
        // Diagnostics (~ once per 0.5s to limit store churn).
        this.fpsAccum += dt;
        this.fpsFrames++;
        if (this.fpsAccum >= 0.5) {
            const fps = Math.round(this.fpsFrames / this.fpsAccum);
            this.store.setState((st) => ({
                diag: {
                    ...st.diag, fps, drawCalls: draws,
                    cameraPos: [round(this.camera.position[0]), round(this.camera.position[1]), round(this.camera.position[2])],
                    loadedAssets: this.scene.loadedAssetCount,
                },
            }));
            this.fpsAccum = 0;
            this.fpsFrames = 0;
        }
        this.raf = requestAnimationFrame(this.loop);
    };
    /** Test-only: place the visitor at a position/orientation (same path as spawn). */
    debugTeleport(x, z, yaw) {
        this.controller.reset([x, 0, z], yaw);
        this.camera.updateFirstPerson(this.controller.eye, this.controller.yaw, this.controller.pitch);
        // Recompute focus immediately so tests can read the prompt, and sync diag
        // position immediately (bypassing the 0.5s throttle) for deterministic tests.
        const focus = this.interactions.focused(this.controller.eye);
        const p = this.controller.eye;
        this.store.setState((st) => ({
            focusedInteractionPrompt: focus ? focus.prompt : null,
            diag: { ...st.diag, cameraPos: [round(p[0]), round(p[1]), round(p[2])] },
        }));
    }
    /** Test-only: activate the currently focused interaction (same as pressing E). */
    debugInteractFocused() {
        const focus = this.interactions.focused(this.controller.eye);
        if (!focus)
            return false;
        this.interactions.activate(focus, this.interactionContext());
        return true;
    }
    /** Scenario list for the timeline UI. */
    scenarios() { return orderedScenarios(this.manifest); }
    story(id) { return this.manifest.stories.find((x) => x.id === id) ?? null; }
    districtManifest() { return this.manifest; }
    dispose() {
        this.running = false;
        cancelAnimationFrame(this.raf);
        removeEventListener('resize', this.resize);
        this.input.dispose();
        this.scene.dispose();
    }
}
function round(n) { return Math.round(n * 10) / 10; }
//# sourceMappingURL=app.js.map