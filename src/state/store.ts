import { useSyncExternalStore } from 'react';

/** Minimal external store: plain objects + subscribe, consumed through selectors. */
export function createStore<T extends object>(initial: T) {
  let state = initial;
  const listeners = new Set<() => void>();

  const get = () => state;
  const set = (patch: Partial<T>) => {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
  const use = <U,>(selector: (s: T) => U): U =>
    useSyncExternalStore(subscribe, () => selector(state), () => selector(state));

  return { get, set, subscribe, use };
}
