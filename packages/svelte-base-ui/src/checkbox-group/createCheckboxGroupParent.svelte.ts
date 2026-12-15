import { untrack } from 'svelte';
import { EMPTY_ARRAY } from '../utils/empty.js';
import type { CheckboxGroupChangeEventDetails } from './types.js';

export interface CreateCheckboxGroupParentParameters {
  getAllValues: () => string[] | undefined;
  getValue: () => string[];
  onValueChange?:
    ((value: string[], eventDetails: CheckboxGroupChangeEventDetails) => void) | undefined;
}

export interface CheckboxGroupParentController {
  disabledStates: Map<string, boolean>;
  registerChildId: (value: string, id: string) => () => void;
  getParentProps: () => {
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
  let uncontrolledState: string[] = untrack(() => params.getValue());
  const disabledStates = new Map<string, boolean>();
  let status = $state<'on' | 'off' | 'mixed'>('mixed');
  const childIdRegistry = new Map<string, readonly string[]>();
  let childIdVersion = $state(0);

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

  function getParentProps() {
    void childIdVersion;
    const allValues = params.getAllValues() ?? EMPTY_ARRAY;
    const value = params.getValue();
    const checked = allValues.length > 0 && value.length === allValues.length;
    const indeterminate = value.length !== allValues.length && value.length > 0;
    const ariaControls =
      allValues.flatMap((v) => childIdRegistry.get(v) ?? EMPTY_ARRAY).join(' ') || undefined;

    return {
      indeterminate,
      checked,
      'aria-controls': ariaControls,
      onCheckedChange(_nextChecked: boolean, eventDetails: CheckboxGroupChangeEventDetails) {
        const currentAllValues = params.getAllValues() ?? EMPTY_ARRAY;
        const currentValue = params.getValue();

        const none = currentAllValues.filter(
          (v) => disabledStates.get(v) && uncontrolledState.includes(v),
        );
        const all = currentAllValues.filter(
          (v) => !disabledStates.get(v) || uncontrolledState.includes(v),
        );

        const allOnOrOff =
          uncontrolledState.length === all.length || uncontrolledState.length === 0;

        if (allOnOrOff) {
          if (currentValue.length === all.length) {
            params.onValueChange?.(none, eventDetails);
          } else {
            params.onValueChange?.(all, eventDetails);
          }
          return;
        }

        let nextStatus: 'on' | 'off' | 'mixed' = 'mixed';
        let nextValue = uncontrolledState;

        if (status === 'mixed') {
          nextStatus = 'on';
          nextValue = all;
        } else if (status === 'on') {
          nextStatus = 'off';
          nextValue = none;
        }

        params.onValueChange?.(nextValue, eventDetails);

        if (!eventDetails.isCanceled) {
          status = nextStatus;
        }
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

        params.onValueChange?.(newValue, eventDetails);

        if (!eventDetails.isCanceled) {
          uncontrolledState = newValue;
          status = 'mixed';
        }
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
