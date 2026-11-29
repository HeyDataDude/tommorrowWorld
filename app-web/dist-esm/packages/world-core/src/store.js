/**
 * Minimal, dependency-free observable store (zustand-shaped).
 *
 * Track B uses real `zustand`; Track A uses this. Same mental model: a single
 * state object, `setState` with a partial or updater, `subscribe` for changes,
 * `getState` for reads. Keeping the shape identical lets both tracks share the
 * store contract documented in ARCHITECTURE.md.
 */
export function createStore(initial) {
    let state = initial;
    const listeners = new Set();
    return {
        getState: () => state,
        setState(updater) {
            const partial = typeof updater === 'function' ? updater(state) : updater;
            const prev = state;
            state = { ...state, ...partial };
            if (state !== prev) {
                for (const l of listeners)
                    l(state, prev);
            }
        },
        subscribe(listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
    };
}
//# sourceMappingURL=store.js.map