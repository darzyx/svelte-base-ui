import { untrack } from 'svelte';
import { isDev } from '../utils/env.js';
import { error } from '../utils/log.js';
import { defaultItemEquality } from './itemEquality.js';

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
  /**
   * Optional component & state names for dev-mode controlled/uncontrolled switch warnings.
   */
  name?: string | undefined;
  state?: string | undefined;
}

export interface ControllableState<T> {
  readonly current: T;
  /** Whether the prop was initially provided (controlled / bound) rather than uncontrolled. */
  readonly isControlled: boolean;
  /**
   * Attempts to update the state to `next`.
   * Returns `true` if `current` reflects `next` after writing, or `false` if a locked
   * controlled binding rejected the write (so callers can immediately restore DOM state).
   */
  set: (next: T) => boolean;
}

/**
 * Unifies uncontrolled (`default*`), controlled (`prop`), and Svelte two-way bound (`bind:*`)
 * state. Never pass a fallback to `$bindable()` in the component; let this primitive resolve
 * `defaultValue` when `prop()` is `undefined` (see ADR 001).
 */
export function createControllableState<T>(
  options: ControllableStateOptions<T>,
): ControllableState<T> {
  let internal = $state.raw<T>(untrack(() => options.defaultValue()));
  const initialControlled = untrack(() => options.prop() !== undefined);
  let hasWrittenSelf = false;
  let lastSelfWritten: T | undefined = undefined;

  if (isDev() && options.name) {
    let warnedSwitch = false;
    $effect(() => {
      const propVal = options.prop();
      const nowControlled = propVal !== undefined;
      if (warnedSwitch) {
        return;
      }
      if (initialControlled && !nowControlled) {
        warnedSwitch = true;
        error(
          `A component is changing the controlled ${options.state ?? 'value'} state of ${options.name} to be uncontrolled.`,
          'Elements should not switch from controlled to uncontrolled (or vice versa).',
        );
      } else if (
        !initialControlled &&
        nowControlled &&
        !(hasWrittenSelf && Object.is(propVal, lastSelfWritten))
      ) {
        warnedSwitch = true;
        error(
          `A component is changing the uncontrolled ${options.state ?? 'value'} state of ${options.name} to be controlled.`,
          'Elements should not switch from uncontrolled to controlled (or vice versa).',
        );
      }
    });
  }

  return {
    get current(): T {
      const propValue = options.prop();
      // When uncontrolled, writing to an unbound `$bindable()` prop wraps objects/arrays
      // in Svelte `$state` proxies. Return raw `internal` when the prop only reflects our own write.
      if (!initialControlled && hasWrittenSelf && Object.is(propValue, lastSelfWritten)) {
        return internal;
      }
      return propValue !== undefined ? propValue : internal;
    },
    get isControlled(): boolean {
      return initialControlled;
    },
    set(next: T): boolean {
      const wasControlled = untrack(() => options.prop() !== undefined);
      internal = next;
      hasWrittenSelf = true;
      options.onPropWrite(next);
      const afterProp = untrack(() => options.prop());
      lastSelfWritten = afterProp;
      if (!initialControlled) {
        return true;
      }
      const after = afterProp !== undefined ? afterProp : internal;
      const accepted =
        Object.is(after, next) ||
        (typeof next === 'object' &&
          next !== null &&
          typeof after === 'object' &&
          after !== null &&
          defaultItemEquality(after, next));
      if (wasControlled && !accepted) {
        internal = after;
        return false;
      }
      return accepted;
    },
  };
}
