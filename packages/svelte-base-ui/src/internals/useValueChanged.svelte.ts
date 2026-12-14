import { untrack } from 'svelte';

/**
 * Runs `onChange(previousValue)` synchronously before paint (`$effect.pre`)
 * whenever `getValue()` changes according to `!==` (retaining `-0` without
 * treating `0 -> -0` as a change, matching upstream `useValueChanged`).
 */
export function createValueChanged<T>(
  getValue: () => T,
  onChange: (previousValue: T) => void,
): void {
  let prev = untrack(getValue);

  $effect.pre(() => {
    const next = getValue();
    if (prev !== next) {
      const old = prev;
      prev = next;
      untrack(() => onChange(old));
    } else {
      prev = next;
    }
  });
}

export const useValueChanged = createValueChanged;
