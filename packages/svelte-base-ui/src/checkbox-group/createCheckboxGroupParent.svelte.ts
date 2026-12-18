import { untrack } from 'svelte';
import { EMPTY_ARRAY } from '../utils/empty.js';
import type { CheckboxGroupChangeEventDetails } from './types.js';

function hasSameValues(a: readonly string[], b: readonly string[]): boolean {
  return a === b || (a.length === b.length && a.every((v) => b.includes(v)));
}

interface LastChange {
  proposed: string[];
  mixed: string[];
  // The value a parent change was made from.
  from?: string[] | undefined;
  // The value in the commit the change rendered in, which the handler may have transformed.
  stored?: string[] | undefined;
}

export interface CreateCheckboxGroupParentParameters {
  getAllValues: () => string[] | undefined;
  getValue: () => string[];
  onValueChange?:
    | ((value: string[], eventDetails: CheckboxGroupChangeEventDetails) => void)
    | undefined;
}

export interface CheckboxGroupParentController {
  disabledStates: Map<string, boolean>;
  registerChildId: (value: string, id: string) => () => void;
  getParentProps: (indeterminate?: boolean) => {
    indeterminate: boolean;
    checked: boolean;
    'aria-controls': string | undefined;
    onCheckedChange: (checked: boolean, eventDetails: CheckboxGroupChangeEventDetails) => void;
  };
  getChildProps: (value: string) => {
    checked: boolean;
    onCheckedChange: (checked: boolean, eventDetails: CheckboxGroupChangeEventDetails) => void;
  };
}

export function createCheckboxGroupParent(
  params: CreateCheckboxGroupParentParameters,
): CheckboxGroupParentController {
  // The last proposed value and the mixed selection the parent returns to, which the cycle
  // advances from.
  let lastChange: LastChange | null = null;
  let changeCommit = $state(0);
  const disabledStates = new Map<string, boolean>();
  const childIdRegistry = new Map<string, readonly string[]>();
  let childIdVersion = $state(0);

  $effect.pre(() => {
    const value = params.getValue();
    void changeCommit;
    if (lastChange) {
      lastChange.stored ??= value.slice();
    }
  });

  function changeValue(
    nextValue: string[],
    mixed: string[],
    eventDetails: CheckboxGroupChangeEventDetails,
    from?: string[],
  ): void {
    const allValues = params.getAllValues() ?? EMPTY_ARRAY;
    params.onValueChange?.(nextValue, eventDetails);

    if (!eventDetails.isCanceled) {
      lastChange = {
        proposed: nextValue,
        // A full selection isn't a mixed one to return to, even once `allValues` grows.
        mixed: mixed.length < allValues.length ? mixed.slice() : [],
        from: from?.slice(),
      };
      // Commits even when the handler ignores the change, so a later `value` isn't read back
      // as what it stored.
      changeCommit += 1;
    }
  }

  function registerChildId(childValue: string, childId: string): () => void {
    untrack(() => {
      const prev = childIdRegistry.get(childValue) ?? EMPTY_ARRAY;
      childIdRegistry.set(childValue, prev.concat(childId));
      childIdVersion += 1;
    });

    return () => {
      untrack(() => {
        const nextIds = (childIdRegistry.get(childValue) ?? EMPTY_ARRAY).filter(
          (id) => id !== childId,
        );
        if (nextIds.length === 0) {
          childIdRegistry.delete(childValue);
        } else {
          childIdRegistry.set(childValue, nextIds);
        }
        childIdVersion += 1;
      });
    };
  }

  function getParentProps(indeterminateProp = false) {
    void childIdVersion;
    const allValues = params.getAllValues() ?? EMPTY_ARRAY;
    const value = params.getValue();
    const checked = allValues.length > 0 && value.length === allValues.length;
    const indeterminate = !checked && value.length > 0;
    const ariaControls =
      allValues.flatMap((v) => childIdRegistry.get(v) ?? EMPTY_ARRAY).join(' ') || undefined;

    return {
      indeterminate,
      checked,
      'aria-controls': ariaControls,
      onCheckedChange(_nextChecked: boolean, eventDetails: CheckboxGroupChangeEventDetails) {
        const currentAllValues = params.getAllValues() ?? EMPTY_ARRAY;
        const currentValue = params.getValue();
        const currentChecked =
          currentAllValues.length > 0 && currentValue.length === currentAllValues.length;
        const currentIndeterminate = !currentChecked && currentValue.length > 0;

        // Restart the cycle from a value set from outside, or from a partial selection only the
        // parent's `indeterminate` prop knows about, as with a nested group.
        let currentLastChange = lastChange;
        if (
          (indeterminateProp && !currentIndeterminate) ||
          !currentLastChange?.stored ||
          (!hasSameValues(currentValue, currentLastChange.stored) &&
            !hasSameValues(currentValue, currentLastChange.proposed))
        ) {
          currentLastChange = null;
        }
        const mixed = currentLastChange?.mixed ?? currentValue;
        // Retry a parent change if the handler kept the same selection, even in a new array.
        const proposed =
          currentLastChange &&
          (!currentLastChange.from || !hasSameValues(currentValue, currentLastChange.from))
            ? currentLastChange.proposed
            : currentValue;

        // Disabled children keep their current state while enabled children cycle through all,
        // none, and the remembered mixed selection.
        const proposedSet = new Set(proposed);
        const mixedSet = new Set(mixed);
        const isProposed = (v: string) => proposedSet.has(v);
        const isMixed = (v: string) => mixedSet.has(v);
        const enabled = currentAllValues.filter((v) => !disabledStates.get(v));

        const allChecked = enabled.every(isProposed);
        const restoreMixed = !allChecked && !enabled.some(isProposed) && enabled.some(isMixed);

        const next = currentAllValues.filter((v) =>
          disabledStates.get(v)
            ? currentValue.includes(v)
            : !allChecked && (!restoreMixed || isMixed(v)),
        );
        // The mixed selection keeps its own order, which a form may compare with the initial value.
        const nextValue =
          next.length === mixed.length && next.every(isMixed) ? mixed.slice() : next;

        changeValue(nextValue, mixed, eventDetails, currentValue);
      },
    };
  }

  function getChildProps(childValue: string) {
    const value = params.getValue();
    return {
      checked: value.includes(childValue),
      onCheckedChange(nextChecked: boolean, eventDetails: CheckboxGroupChangeEventDetails) {
        const current = params.getValue();
        const newValue = current.slice();
        if (nextChecked) {
          if (!newValue.includes(childValue)) {
            newValue.push(childValue);
          }
        } else {
          const idx = newValue.indexOf(childValue);
          if (idx !== -1) {
            newValue.splice(idx, 1);
          }
        }

        changeValue(newValue, newValue, eventDetails);
      },
    };
  }

  return {
    disabledStates,
    registerChildId,
    getParentProps,
    getChildProps,
  };
}
