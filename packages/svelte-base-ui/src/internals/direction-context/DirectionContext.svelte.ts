import { createContext } from 'svelte';

export type TextDirection = 'ltr' | 'rtl';

export interface DirectionContextValue {
  readonly current: TextDirection;
  readonly direction: TextDirection;
}

const DEFAULT_DIRECTION: DirectionContextValue = {
  current: 'ltr',
  direction: 'ltr',
};

const [getDirectionContextInternal, setDirectionContextInternal] =
  createContext<DirectionContextValue>();

export function setDirectionContext(value: DirectionContextValue): void {
  setDirectionContextInternal(value);
}

/**
 * Returns a reactive direction object (`dir.current` / `dir.direction`: `'ltr' | 'rtl'`).
 * Do not destructure if you want updates from an ancestor `DirectionProvider` to stay reactive.
 */
export function useDirection(): DirectionContextValue {
  try {
    return getDirectionContextInternal() ?? DEFAULT_DIRECTION;
  } catch {
    return DEFAULT_DIRECTION;
  }
}
