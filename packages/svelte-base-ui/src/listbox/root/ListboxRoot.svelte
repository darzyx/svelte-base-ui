<script lang="ts" generics="Value, Multiple extends boolean | 'opt-in' | undefined = false">
  import { untrack } from 'svelte';
  import { EMPTY_ARRAY } from '../../utils/empty.js';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { ListboxStore } from '../store.svelte.js';
  import { getSelectedValueSet } from '../utils/listSelection.js';
  import { createHighlightChangeNotifier } from '../utils/createHighlightChangeNotifier.svelte.js';
  import { setListboxRootContext } from './ListboxRootContext.svelte.js';
  import type {
    ListboxInputValue,
    ListboxItemValue,
    ListboxRootChangeEventDetails,
    ListboxRootProps,
  } from '../types.js';

  let {
    value = $bindable<ListboxInputValue<Value, Multiple> | null | undefined>(),
    defaultValue,
    onValueChange,
    disabled = false,
    multiple: multipleProp = false as Multiple,
    activateOnFocus = false,
    orientation = 'vertical',
    onItemHighlighted,
    children,
  }: ListboxRootProps<Value, Multiple> = $props();

  const generatedId = $props.id();

  const multipleMode = $derived<boolean | 'opt-in'>(multipleProp ?? false);
  const multiple = $derived(multipleMode !== false);

  // The value of an empty selection. An uncontrolled listbox keeps the one it started with as its
  // default, since the default must not change with `multiple`.
  const initialEmptyValue = untrack(() => ((multipleProp ?? false) !== false ? EMPTY_ARRAY : null));

  // `value` keeps the public shape: a single value, or an array when `multiple` is set.
  const valueState = createControllableState<any>({
    prop: () => value,
    onPropWrite: (next) => {
      value = next;
    },
    defaultValue: () => defaultValue ?? initialEmptyValue,
    name: 'Listbox',
    state: 'value',
  });

  // An uncontrolled value changes shape with `multiple`: a single value becomes the only selected
  // one, and the first of the selected values stays selected.
  let previousMultiple = untrack(() => multiple);
  $effect.pre(() => {
    const currentMultiple = multiple;
    if (previousMultiple !== currentMultiple) {
      previousMultiple = currentMultiple;
      if (!valueState.isControlled) {
        const currentValue = untrack(() => valueState.current);
        if (currentMultiple) {
          valueState.set(currentValue == null ? EMPTY_ARRAY : [currentValue]);
        } else if (Array.isArray(currentValue)) {
          valueState.set(currentValue[0] ?? null);
        }
      }
    }
  });

  const EMPTY_SELECTED: any[] = [];

  // Internally, selection is always tracked as an array of selected values.
  const selectedValues = $derived.by<any[]>(() => {
    const current = valueState.current;
    if (multiple) {
      if (!Array.isArray(current) || current.length === 0) {
        return EMPTY_SELECTED;
      }
      return [...current];
    }
    // `null` is a value an item can have, as in Select, so it's selected while the value is
    // `null`. It's also the value when nothing is selected.
    return [current];
  });

  const store = new ListboxStore(
    untrack(() => ({
      id: generatedId,
      multiple: multipleMode,
      value: selectedValues,
      activateOnFocus,
      orientation,
      disabled,
    })),
  );

  // Parts report the next selection as an array; convert it to the public shape.
  store.context.setValue = (
    nextSelectedValues: any[],
    eventDetails: ListboxRootChangeEventDetails,
  ) => {
    // Nothing changes when the selection is the same, such as selecting all items twice.
    if (isSameSelection(nextSelectedValues, store.state.value)) {
      return;
    }

    const nextValue = multiple ? nextSelectedValues : (nextSelectedValues[0] ?? null);
    onValueChange?.(nextValue, eventDetails);

    if (eventDetails.isCanceled) {
      return;
    }

    valueState.set(nextValue);
  };

  $effect.pre(() => {
    store.syncRootState({
      id: generatedId,
      multiple: multipleMode,
      value: selectedValues,
      activateOnFocus,
      orientation,
      disabled,
    });
  });

  createHighlightChangeNotifier<ListboxItemValue<Value, Multiple>>({
    store,
    getOnItemHighlighted: () => onItemHighlighted,
  });

  setListboxRootContext(store);

  /** Whether two selections hold the same values, in any order. */
  function isSameSelection(a: any[], b: any[]): boolean {
    if (a === b) {
      return true;
    }
    if (a.length !== b.length) {
      return false;
    }
    const selected = getSelectedValueSet(b);
    return a.every((v) => selected.has(v));
  }
</script>

{@render children?.()}
