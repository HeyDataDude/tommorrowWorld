/**
 * The world runtime store (Track A). Mirrors the zustand store shape used by
 * Track B so both tracks share one documented state contract. Presentation
 * (UI) subscribes; it never mutates engine internals directly.
 */
import { createStore } from '../../packages/world-core/src/index.js';
export function createWorldStore(initial) {
    return createStore({
        phase: 'cinematic',
        districtId: initial.districtId,
        scenarioId: initial.scenarioId,
        focusedInteractionPrompt: null,
        openStoryId: null,
        mapOpen: false,
        devOpen: false,
        paused: false,
        insideBuildingId: null,
        settings: { quality: 'high', reducedMotion: false, muted: false, invertY: false },
        diag: {
            fps: 0, drawCalls: 0, loadedAssets: 0, cameraPos: [0, 0, 0],
            sceneState: 'idle', lastError: null,
        },
    });
}
//# sourceMappingURL=world-store.js.map