/**
 * Minimal, dependency-free observable store (zustand-shaped).
 *
 * Track B uses real `zustand`; Track A uses this. Same mental model: a single
 * state object, `setState` with a partial or updater, `subscribe` for changes,
 * `getState` for reads. Keeping the shape identical lets both tracks share the
 * store contract documented in ARCHITECTURE.md.
 */

export type Updater<T> = Partial<T> | ((prev: T) => Partial<T>);
export type Listener<T> = (state: T, prev: T) => void;

export interface Store<T> {
  getState(): T;
  setState(updater: Updater<T>): void;
  subscribe(listener: Listener<T>): () => void;
}

export function createStore<T extends object>(initial: T): Store<T> {
  let state = initial;
  const listeners = new Set<Listener<T>>();

  return {
    getState: () => state,
    setState(updater) {
      const partial = typeof updater === 'function' ? updater(state) : updater;
      const prev = state;
      state = { ...state, ...partial };
      if (state !== prev) {
        for (const l of listeners) l(state, prev);
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
