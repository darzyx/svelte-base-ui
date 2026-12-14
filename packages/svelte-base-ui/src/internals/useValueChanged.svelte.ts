import { untrack } from 'svelte';

/**
 * Runs `onChange(previousValue)` synchronously before paint (`$effect.pre`)
 * whenever `getValue()` changes according to `Object.is`.
 */
export function createValueChanged<T>(
  getValue: () => T,
  onChange: (previousValue: T) => void,
): void {
  let prev = untrack(getValue);

  $effect.pre(() => {
    const next = getValue();
    if (!Object.is(prev, next)) {
      const old = prev;
      prev = next;
      untrack(() => onChange(old));
    }
  });
}

export const useValueChanged = createValueChanged;
