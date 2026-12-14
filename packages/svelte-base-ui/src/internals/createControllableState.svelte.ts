import { untrack } from 'svelte';

export interface ControllableStateOptions<T> {
  /**
   * Getter returning the current value of the `$bindable()` prop (`undefined` when uncontrolled).
   */
  prop: () => T | undefined;
  /**
   * Setter writing back to the `$bindable()` prop on non-canceled updates.
   */
  onPropWrite: (next: T) => void;
  /**
   * Getter returning the default value used when the prop is initially `undefined`.
   */
  defaultValue: () => T;
}

export interface ControllableState<T> {
  readonly current: T;
  set: (next: T) => void;
}

/**
 * Unifies uncontrolled (`default*`), controlled (`prop`), and Svelte two-way bound (`bind:*`)
 * state. Never pass a fallback to `$bindable()` in the component; let this primitive resolve
 * `defaultValue` when `prop()` is `undefined` (see ADR 001).
 */
export function createControllableState<T>(
  options: ControllableStateOptions<T>,
): ControllableState<T> {
  let internal = $state<T>(untrack(() => options.defaultValue()));

  return {
    get current(): T {
      const propValue = options.prop();
      return propValue !== undefined ? propValue : internal;
    },
    set(next: T): void {
      internal = next;
      options.onPropWrite(next);
    },
  };
}
