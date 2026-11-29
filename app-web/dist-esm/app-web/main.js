/**
 * Track A entry point. Boots the engine + UI, wires audio to scenario changes,
 * and handles WebGL-unavailable and runtime-error fallbacks gracefully.
 */
import { TOMORROW_DISTRICT } from '../content/tomorrow-district.js';
import { TomorrowApp } from './engine/app.js';
import { UI } from './ui/ui.js';
import { AudioEngine } from './engine/audio.js';
function fatal(title, message) {
    const boot = document.querySelector('.boot');
    boot?.classList.add('hidden');
    const node = document.createElement('div');
    node.className = 'fatal';
    node.innerHTML = `<div class="box"><h2>${title}</h2><p>${message}</p></div>`;
    document.body.append(node);
}
function main() {
    const canvas = document.getElementById('scene');
    const mount = document.getElementById('app');
    if (!canvas || !mount) {
        fatal('Setup error', 'Canvas or mount node missing.');
        return;
    }
    // WebGL2 availability check (graceful fallback).
    if (!canvas.getContext('webgl2')) {
        fatal('WebGL unavailable', 'Tomorrow World needs a browser with WebGL2 enabled. Try a recent Chrome, Edge, Firefox, or Safari with hardware acceleration on.');
        return;
    }
    let app;
    try {
        app = new TomorrowApp(canvas, TOMORROW_DISTRICT);
    }
    catch (err) {
        fatal('Could not start the world', String(err.message ?? err));
        return;
    }
    const ui = new UI(app, mount);
    const audio = new AudioEngine();
    // Audio follows scenario + mute setting.
    let lastScenario = app.store.getState().scenarioId;
    let lastMuted = app.store.getState().settings.muted;
    app.store.subscribe((s) => {
        if (s.scenarioId !== lastScenario) {
            lastScenario = s.scenarioId;
            const sc = app.scenarios().find((x) => x.id === s.scenarioId);
            audio.transition(sc ? 70 + (sc.year - 2030) * 0.6 : 80);
        }
        if (s.settings.muted !== lastMuted) {
            lastMuted = s.settings.muted;
            audio.setMuted(s.settings.muted);
        }
    });
    // Start ambient on the first gesture (browser autoplay policy).
    const kick = () => {
        audio.startAmbient(72);
        removeEventListener('pointerdown', kick);
        removeEventListener('keydown', kick);
    };
    addEventListener('pointerdown', kick);
    addEventListener('keydown', kick);
    // Surface uncaught errors into the dev panel's diagnostics.
    addEventListener('error', (e) => {
        app.store.setState((st) => ({ diag: { ...st.diag, lastError: e.message } }));
    });
    try {
        app.start();
    }
    catch (err) {
        fatal('Render error', String(err.message ?? err));
        return;
    }
    // Hide boot once the first frame is up.
    requestAnimationFrame(() => {
        const boot = document.querySelector('.boot');
        if (boot) {
            boot.style.opacity = '0';
            setTimeout(() => boot.classList.add('hidden'), 650);
        }
    });
    // Expose for Playwright/e2e introspection + deterministic interaction tests.
    // These are thin pass-throughs to the same public API the UI uses; they add
    // no behavior the user could not reach by walking + pressing E.
    window.__tw = {
        getState: () => app.store.getState(),
        enterWorld: () => app.enterWorld(),
        setScenario: (id) => app.setScenario(id),
        toggleScenario: () => app.toggleScenario(),
        scenarios: () => app.scenarios().map((s) => s.id),
        openStory: (id) => app.openStory(id),
        closeStory: () => app.closeStory(),
        teleport: (x, z, yaw) => app.debugTeleport(x, z, yaw),
        interactNow: () => app.debugInteractFocused(),
        focusedPrompt: () => app.store.getState().focusedInteractionPrompt,
        ui,
    };
}
if (document.readyState === 'loading')
    addEventListener('DOMContentLoaded', main);
else
    main();
//# sourceMappingURL=main.js.map