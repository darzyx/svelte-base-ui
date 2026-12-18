<script lang="ts" generics="Value, Multiple extends boolean | undefined = false, Item = Value">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createUnmountAfterClose } from '../../internals/createUnmountAfterClose.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { defaultItemEquality } from '../../internals/itemEquality.js';
  import { stringifyAsLabel } from '../../internals/serializeValue.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    createRegisterFieldControl,
    DEFAULT_FIELD_ROOT_CONTEXT,
    useFieldRootContext,
  } from '../../internals/field-root-context/index.js';
  import { getHiddenInputType } from '../../internals/getHiddenInputType.js';
  import { handleHiddenInputInvalid } from '../../internals/handleHiddenInputInvalid.js';
  import { useFormContext } from '../../internals/form-context/index.js';
  import { createLabelableId } from '../../internals/labelable-provider/index.js';
  import { visuallyHiddenInput, visuallyHiddenInputPinned } from '../../utils/visuallyHidden.js';
  import { serializeStyle } from '../../utils/style.js';
  import {
    contains,
    createDismiss,
    createFloatingNodeId,
    FloatingNode,
    FloatingTree,
    getTarget,
    useFloatingTree,
  } from '../../floating/index.js';
  import {
    findCollectionItem,
    flattenLeafItems,
    isComboboxItemCollection,
  } from '../items/createItems.js';
  import { ComboboxStore } from '../store/ComboboxStore.svelte.js';
  import { setComboboxRootContext } from '../ComboboxContext.svelte.js';
  import type { ComboboxRootChangeEventDetails, ComboboxRootProps } from '../types.js';

  let {
    items,
    filteredItems,
    filter,
    value = $bindable<(Multiple extends true ? readonly Value[] : Value) | null | undefined>(),
    defaultValue,
    onValueChange,
    inputValue = $bindable<string | undefined>(),
    defaultInputValue,
    onInputValueChange,
    open = $bindable<boolean | undefined>(),
    defaultOpen = false,
    onOpenChange: onOpenChangeProp,
    onOpenChangeComplete,
    onItemHighlighted,
    multiple = false as Multiple,
    autoComplete,
    isItemEqualToValue,
    itemToStringLabel,
    itemToStringValue,
    autoHighlight = false,
    keepHighlight = false,
    highlightItemOnHover = true,
    openOnInputClick = true,
    fillInputOnItemPress = true,
    loopFocus = true,
    inline = false,
    grid = false,
    virtualized = false,
    locale,
    form,
    freeSolo = false,
    ariaAutoCompleteMode = 'list',
    name: nameProp,
    id: idProp,
    inputRef = $bindable<HTMLInputElement | null | undefined>(),
    disabled: disabledProp = false,
    readOnly = false,
    required = false,
    modal = false,
    limit = -1,
    children,
  }: ComboboxRootProps<Value, Multiple, Item> = $props();

  function validateItemsProp(candidate: unknown): void {
    if (
      candidate !== undefined &&
      !Array.isArray(candidate) &&
      !isComboboxItemCollection(candidate)
    ) {
      throw new Error(
        'Base UI: The `items` prop is not a collection. Pass an array or the result of `Combobox.createItems()`.',
      );
    }
  }

  validateItemsProp(untrack(() => items));

  $effect.pre(() => {
    validateItemsProp(items);
  });

  const generatedId = $props.id();
  const fieldCtx = useFieldRootContext();
  const inField = fieldCtx !== DEFAULT_FIELD_ROOT_CONTEXT;
  const hasInputRef = untrack(() => inputRef !== undefined);
  const formCtx = useFormContext();
  const existingTree = useFloatingTree();

  const disabled = $derived(disabledProp || fieldCtx.disabled);
  const name = $derived(nameProp ?? fieldCtx.name);

  const labelableId = createLabelableId({
    id: () => idProp,
    defaultId: generatedId,
  });

  const componentName = untrack(() => (freeSolo ? 'Autocomplete' : 'Combobox'));

  const valueState = createControllableState<any>({
    prop: () => value,
    onPropWrite: (next) => {
      value = next;
    },
    defaultValue: () =>
      defaultValue !== undefined ? defaultValue : freeSolo ? '' : multiple ? [] : null,
    name: componentName,
    state: 'value',
  });

  function resolveInitialLabel(val: any): string {
    if (val === null || val === undefined) return '';
    const src = untrack(() => items);
    const eq = untrack(() => isItemEqualToValue) ?? defaultItemEquality;
    const toLabel = untrack(() => itemToStringLabel);
    if (isComboboxItemCollection(src)) {
      const fromCol = src.findItem(val, eq);
      if (fromCol !== undefined) {
        return src.itemLabel(fromCol);
      }
      const ext = untrack(() => filteredItems);
      const extData = isComboboxItemCollection(ext)
        ? ext.data
        : (ext as readonly any[] | undefined);
      if (extData) {
        const flat = flattenLeafItems(extData);
        const map = new Map<any, any>();
        for (const item of flat) {
          if (item == null) continue;
          const v = src.value(item);
          if (!map.has(v)) map.set(v, item);
        }
        const found = findCollectionItem(map, val, eq);
        if (found !== undefined) {
          return src.itemLabel(found);
        }
      }
      if (
        !toLabel &&
        typeof val === 'object' &&
        'label' in val &&
        typeof (val as any).label === 'function'
      ) {
        return (val as any).value != null ? String((val as any).value) : '';
      }
      return stringifyAsLabel(val, toLabel);
    }
    if (
      !toLabel &&
      typeof val === 'object' &&
      'label' in val &&
      typeof (val as any).label === 'function'
    ) {
      return (val as any).value != null ? String((val as any).value) : '';
    }
    return stringifyAsLabel(val, toLabel);
  }

  const initialDerivedInputValue = untrack(() => {
    const initVal = valueState.current;
    if (freeSolo && typeof initVal === 'string') return initVal;
    if (!multiple && initVal !== null && initVal !== undefined) {
      return resolveInitialLabel(initVal);
    }
    return '';
  });

  const hasExternalInputValue = untrack(() => inputValue !== undefined);
  const inputValueState = createControllableState<string>({
    prop: () => inputValue,
    onPropWrite: (next) => {
      inputValue = next;
    },
    defaultValue: () =>
      defaultInputValue !== undefined ? defaultInputValue : initialDerivedInputValue,
    name: componentName,
    state: 'inputValue',
  });

  const openState = createControllableState<boolean>({
    prop: () => open,
    onPropWrite: (next) => {
      open = next;
    },
    defaultValue: () => defaultOpen,
    name: componentName,
    state: 'open',
  });

  let unmountLifecycle: ReturnType<typeof createUnmountAfterClose>;
  let openChangeFromStore = false;

  const store = new ComboboxStore({
    items: () => items,
    filteredItems: () => filteredItems,
    filter: () => filter,
    value: () => valueState.current,
    inputValue: () =>
      freeSolo && !hasExternalInputValue
        ? String(valueState.current ?? '')
        : inputValueState.current,
    hasInputValue: () => hasExternalInputValue || defaultInputValue !== undefined,
    open: () => openState.current,
    mounted: () => unmountLifecycle.mounted,
    transitionStatus: () => unmountLifecycle.transitionStatus,
    multiple: () => Boolean(multiple),
    freeSolo: () => freeSolo,
    ariaAutoCompleteMode: () => ariaAutoCompleteMode,
    loopFocus: () => loopFocus,
    inline: () => inline,
    grid: () => grid,
    virtualized: () => virtualized,
    locale: () => locale,
    autoHighlight: () => autoHighlight,
    keepHighlight: () => keepHighlight,
    highlightItemOnHover: () => highlightItemOnHover,
    openOnInputClick: () => openOnInputClick,
    fillInputOnItemPress: () => fillInputOnItemPress,
    isItemEqualToValue: () => isItemEqualToValue,
    itemToStringLabel: () => itemToStringLabel,
    itemToStringValue: () => itemToStringValue,
    disabled: () => disabled,
    readOnly: () => readOnly,
    required: () => required,
    modal: () => modal,
    limit: () => limit,
    floatingId: () => `${generatedId}-listbox`,
    rootId: () => labelableId(),
    inputId: () => labelableId(),
    name: () => name,
    form: () => form,
    onValueChange(nextVal, details) {
      onValueChange?.(nextVal, details);
    },
    commitValue(nextVal) {
      return valueState.set(nextVal);
    },
    onInputValueChange(nextInput, details) {
      onInputValueChange?.(nextInput, details);
    },
    commitInputValue(nextInput) {
      if (freeSolo && !hasExternalInputValue) {
        return true;
      }
      return inputValueState.set(nextInput);
    },
    onOpenChange(nextOpen: boolean, details: ComboboxRootChangeEventDetails) {
      onOpenChangeProp?.(nextOpen, details);
      if (
        !details.isCanceled &&
        !nextOpen &&
        store.inputInsidePopup &&
        (details.reason === REASONS.focusOut || details.reason === REASONS.outsidePress)
      ) {
        fieldCtx.setTouched(true);
        fieldCtx.setFocused(false);
        if (fieldCtx.validationMode === 'onBlur') {
          fieldCtx.validation.commit(freeSolo ? store.inputValue : valueState.current);
        }
      }
    },
    commitOpen(nextOpen: boolean) {
      openChangeFromStore = true;
      openState.set(nextOpen);
    },
    onOpenChangeComplete(next) {
      onOpenChangeComplete?.(next);
    },
    onItemHighlighted(itemValue, details) {
      onItemHighlighted?.(itemValue, details);
    },
    onForceUnmount() {
      unmountLifecycle.forceUnmount();
    },
  });

  unmountLifecycle = createUnmountAfterClose({
    open: () => openState.current || inline,
    getElement: () => store.popupElement,
    preventUnmountOnClose: () => store.preventUnmountingOnClose,
    setPreventUnmountOnClose: (val) => store.setPreventUnmountingOnClose(val),
    onUnmount() {
      store.clearAfterUnmount();
      onOpenChangeComplete?.(false);
    },
  });

  function isSelectedValueDirty(nextVal: any, initialVal: any): boolean {
    if (freeSolo) {
      return String(nextVal ?? '') !== String(initialVal ?? '');
    }
    if (multiple) {
      const nextArr = Array.isArray(nextVal) ? nextVal : [];
      const initArr = Array.isArray(initialVal) ? initialVal : [];
      if (nextArr.length !== initArr.length) {
        return true;
      }
      for (let i = 0; i < nextArr.length; i += 1) {
        if (!store.isEqual(nextArr[i], initArr[i])) {
          return true;
        }
      }
      return false;
    }
    return !store.isEqual(nextVal, initialVal);
  }

  $effect(() => {
    store.markHydrated();
  });

  $effect.pre(() => {
    const val = freeSolo ? store.inputValue : valueState.current;
    fieldCtx.setFilled(
      freeSolo
        ? String(val ?? '') !== ''
        : multiple
          ? Array.isArray(val) && val.length > 0
          : val !== null && val !== undefined,
    );
  });

  // Sync Field dirty state, clear Form errors, and run Field validation AFTER the DOM
  // (including the hidden input's `value` & `required`) has updated.
  let prevFieldValue = untrack(() => (freeSolo ? store.inputValue : valueState.current));
  $effect(() => {
    const nextVal = freeSolo ? store.inputValue : valueState.current;
    if (Object.is(nextVal, prevFieldValue)) {
      return;
    }
    prevFieldValue = nextVal;
    formCtx.clearErrors(name);
    fieldCtx.setDirty(isSelectedValueDirty(nextVal, fieldCtx.validityData.initialValue));
    fieldCtx.validation.change(nextVal);
  });

  // Handle inline open -> close cleanup (e.g. inline Combobox composed inside Dialog)
  let prevInlineOpen = untrack(() => openState.current);
  $effect(() => {
    const isOpen = openState.current;
    const wasOpen = prevInlineOpen;
    prevInlineOpen = isOpen;
    if (inline && wasOpen && !isOpen) {
      store.pendingQueryHighlight = null;
      store.clearAfterUnmount();
    }
  });

  // Handle pending query highlight (typing -> autoHighlight, clearing -> restore selection anchor)
  const isListActive = $derived(openState.current || (inline && !openState.isControlled));
  let prevOpenForPending = untrack(() => openState.current);
  $effect(() => {
    const isOpen = openState.current;
    const wasOpen = prevOpenForPending;
    prevOpenForPending = isOpen;
    const active = isListActive;
    const query = store.inputValue;
    const isAutoHighlight = autoHighlight;
    void store.filteredItems;
    void store.mountedItemCount;

    if (!isAutoHighlight && store.pendingQueryHighlight?.hasQuery) {
      store.pendingQueryHighlight = null;
    }

    if (wasOpen && !isOpen && store.pendingQueryHighlight?.hasQuery) {
      store.pendingQueryHighlight = null;
    }

    if (query.trim() === '' && store.pendingQueryHighlight?.hasQuery) {
      store.pendingQueryHighlight = null;
    }

    if (!active) {
      if (inline && !isOpen) {
        store.pendingQueryHighlight = null;
      }
      return;
    }

    const pending = store.pendingQueryHighlight;
    if (!pending) {
      return;
    }

    if (pending.hasQuery) {
      if (
        !isAutoHighlight ||
        query.trim() === '' ||
        (inline &&
          autoHighlight !== 'always' &&
          (!store.inputElement ||
            store.inputElement.ownerDocument.activeElement !== store.inputElement))
      ) {
        store.pendingQueryHighlight = null;
        return;
      }
      queueMicrotask(() => {
        if (
          !isListActive ||
          store.inputValue.trim() === '' ||
          !autoHighlight ||
          (inline &&
            autoHighlight !== 'always' &&
            (!store.inputElement ||
              store.inputElement.ownerDocument.activeElement !== store.inputElement))
        ) {
          return;
        }
        const connected = store.getConnectedItems();
        if (connected.length > 0) {
          store.setHighlightedEntry(connected[0]!, 'none');
          store.pendingQueryHighlight = null;
        } else if (store.rawItems !== undefined) {
          store.setHighlightedEntry(null, 'none');
        }
      });
    } else if (query.trim() === '') {
      store.pendingQueryHighlight = null;
      const toggledValue = pending.toggledValue;
      const hadToggledValue = 'toggledValue' in pending && toggledValue !== undefined;
      queueMicrotask(() => {
        if (!isListActive || store.inputValue.trim() !== '') {
          return;
        }
        const enabled = store.getEnabledItems();
        if (hadToggledValue) {
          const toggled = enabled.find((e) => store.isEqual(e.getValue(), toggledValue));
          if (toggled) {
            store.setHighlightedEntry(toggled, 'none');
            return;
          }
        }
        if (!freeSolo) {
          const selected = enabled.find((e) => store.isSelected(e.getValue()));
          if (selected) {
            store.setHighlightedEntry(selected, 'none');
            return;
          }
          if (virtualized && store.rawItems !== undefined && store.hasSelectedValue) {
            const vals = store.flatFilteredValues;
            const selectedIdx = vals.findIndex((v) => store.isSelected(v));
            if (selectedIdx !== -1) {
              store.setVirtualizedActiveIndex(selectedIdx, vals[selectedIdx], 'none');
              return;
            }
          }
          if (store.hasSelectedValue) {
            // A selection exists but is absent from the rendered list; consume restore cleanly.
            store.setHighlightedEntry(null, 'none');
            return;
          }
        }
        if (autoHighlight === 'always') {
          store.setHighlightedEntry(enabled[0] ?? null, 'none');
        } else if (autoHighlight) {
          const currentEl = store.highlightedElement;
          const kept = currentEl ? enabled.find((e) => e.element === currentEl) : undefined;
          store.setHighlightedEntry(kept ?? enabled[0] ?? null, 'none');
        } else {
          store.setHighlightedEntry(null, 'none');
        }
      });
    }
  });

  // Clear instantType when controlled `open` changes externally (not via store.setOpen)
  let prevTrackedOpen = untrack(() => openState.current);
  $effect.pre(() => {
    const isOpen = openState.current;
    if (isOpen !== prevTrackedOpen) {
      prevTrackedOpen = isOpen;
      if (openChangeFromStore) {
        openChangeFromStore = false;
      } else {
        store.setInstantType(undefined);
      }
    } else if (openChangeFromStore) {
      openChangeFromStore = false;
    }
  });

  // Preserve keyboard/pointer highlights (or refresh autoHighlight) when filtered results update
  $effect(() => {
    const active = isListActive;
    void store.flatFilteredValues;
    void store.mountedItemCount;
    void store.itemsVersion;
    void store.listQuery;
    void itemToStringLabel;
    void itemToStringValue;
    void isItemEqualToValue;
    void autoHighlight;
    untrack(() => {
      store.syncHighlightOnRefresh(active);
    });
  });

  // Highlight and scroll the selected item (or first item for autoHighlight) when opening / inline
  const initialOpenOnMount = untrack(() => openState.current);
  let didInlineInitialHighlight = false;
  $effect(() => {
    const active = isListActive;
    if (!active) {
      return;
    }
    const isInlineInitialMount = inline && initialOpenOnMount && !didInlineInitialHighlight;
    if (inline) {
      didInlineInitialHighlight = true;
    }
    queueMicrotask(() => {
      if (
        !isListActive ||
        store.highlightedElement ||
        store.pendingQueryHighlight ||
        store.hasPreservedHighlightChoice
      ) {
        return;
      }
      const enabled = store.getEnabledItems();
      if (!freeSolo && autoHighlight !== true && (!inline || isInlineInitialMount)) {
        const selected = enabled.find((e) => store.isSelected(e.getValue()));
        if (selected) {
          store.setHighlightedEntry(selected, 'none');
          return;
        }
      }
      if (autoHighlight === 'always') {
        if (enabled[0]) {
          store.setHighlightedEntry(enabled[0], 'none');
        }
      }
    });
  });

  const dismiss = createDismiss(store.floatingRootContext, {
    enabled: () => !disabled && !inline,
    outsidePressEvent: () => ({ mouse: 'sloppy', touch: 'intentional' }),
    outsidePress: () => (event) => {
      const target = getTarget(event) as Element | null;
      return (
        !contains(store.triggerElement, target) &&
        !contains(store.clearElement, target) &&
        !contains(store.inputGroupElement, target) &&
        !contains(store.chipsElement, target) &&
        !contains(store.inputElement, target)
      );
    },
    externalTree: existingTree ? undefined : store.floatingTreeRoot,
  });

  $effect.pre(() => {
    const dismissProps = dismiss();
    store.setFloatingInteractionProps(dismissProps.floating ?? {});
    store.setReferenceInteractionProps(dismissProps.reference ?? {});
  });

  const nodeId = createFloatingNodeId(
    `${generatedId}-node`,
    existingTree ? undefined : store.floatingTreeRoot,
  );

  // Sync selectedIndex and handle controlled open interrupting a close animation
  let prevSyncValue = untrack(() => valueState.current);
  $effect.pre(() => {
    const isOpen = openState.current;
    const closeQ = store.closeQuery;
    const curVal = valueState.current;
    const valChanged = !defaultItemEquality(curVal, prevSyncValue);
    prevSyncValue = curVal;
    void store.flatFilteredValues;
    if (isOpen && closeQ !== null) {
      store.handleInterruptedReopen(false);
    }
    store.syncSelectedIndex(valChanged || isOpen || store.rawItems !== undefined);
  });

  // Sync inputValue when value, items, filteredItems, locale, or resolved label changes externally
  // (single non-freeSolo Combobox with uncontrolled inputValue and input outside popup)
  let prevExternalValue = untrack(() => valueState.current);
  let prevItems = untrack(() => items);
  let prevFilteredItems = untrack(() => filteredItems);
  let prevLocale = untrack(() => locale);
  let prevResolvedLabel = untrack(() => {
    const v = valueState.current;
    return !freeSolo && !multiple && v !== null && v !== undefined ? store.getItemLabel(v) : '';
  });

  $effect.pre(() => {
    const currentVal = valueState.current;
    const currentItems = items;
    const currentFiltered = filteredItems;
    const currentLocale = locale;
    const expectedLabel =
      !freeSolo && !multiple && currentVal !== null && currentVal !== undefined
        ? store.getItemLabel(currentVal)
        : '';

    const valueChanged = !defaultItemEquality(currentVal, prevExternalValue);
    const labelChanged = expectedLabel !== prevResolvedLabel;
    const sourceChanged =
      currentItems !== prevItems ||
      currentFiltered !== prevFilteredItems ||
      currentLocale !== prevLocale;

    prevExternalValue = currentVal;
    prevItems = currentItems;
    prevFilteredItems = currentFiltered;
    prevLocale = currentLocale;
    prevResolvedLabel = expectedLabel;

    if (
      !freeSolo &&
      !multiple &&
      !inputValueState.isControlled &&
      defaultInputValue === undefined &&
      !store.inputInsidePopup
    ) {
      if (valueChanged) {
        store.setHasEditedInput(false);
        if (untrack(() => inputValueState.current) !== expectedLabel) {
          store.setInputValue(expectedLabel, REASONS.none);
        }
      } else if (
        (sourceChanged || labelChanged) &&
        !store.hasEditedInput &&
        currentVal !== null &&
        currentVal !== undefined
      ) {
        if (untrack(() => inputValueState.current) !== expectedLabel) {
          store.setInputValue(expectedLabel, REASONS.none);
        }
      }
    }
  });

  const fieldControlRef: { current: HTMLElement | null } = { current: null };
  $effect.pre(() => {
    fieldControlRef.current = store.inputInsidePopup
      ? store.triggerElement
      : (store.inputElement ?? store.triggerElement);
  });

  function getFormValue(): unknown {
    if (freeSolo) {
      return store.inputValue;
    }
    const val = valueState.current;
    if (Array.isArray(val)) {
      return val.map((v) => store.getSerializedValue(v));
    }
    return store.getSerializedValue(val);
  }

  createRegisterFieldControl({
    controlRef: fieldControlRef,
    id: () => labelableId(),
    name: () => nameProp,
    value: () => (freeSolo ? store.inputValue : valueState.current),
    getFormValue,
    enabled: () => !disabled,
  });

  const hiddenInputAttachment: Attachment<HTMLInputElement> = (node) => {
    fieldCtx.validation.inputRef.current = node;
    store.setHiddenInputElement(node);
    untrack(() => {
      inputRef = node;
    });
    return () => {
      if (fieldCtx.validation.inputRef.current === node) {
        fieldCtx.validation.inputRef.current = null;
      }
      if (store.hiddenInputElement === node) {
        store.setHiddenInputElement(null);
      }
      untrack(() => {
        if (inputRef === node) {
          inputRef = null;
        }
      });
    };
  };

  setComboboxRootContext(store);

  const hiddenInputStyle = serializeStyle(visuallyHiddenInput);
  const hiddenOnlyStyle = serializeStyle(visuallyHiddenInputPinned);
  const hasMultipleSelection = $derived(
    multiple && Array.isArray(valueState.current) && valueState.current.length > 0,
  );
  // `multiple` submits through `hiddenInputs`, and the visible input owns the form value when
  // it's outside the popup in `freeSolo` (Autocomplete) mode.
  const hiddenInputOwnsValue = $derived(!multiple && !(freeSolo && store.inputOwnsFormValue));
  const hiddenInputName = $derived(hiddenInputOwnsValue ? name : undefined);
  const hiddenInputType = $derived(
    getHiddenInputType(inField, name, autoComplete, required, hasInputRef),
  );
  const hiddenInputId = $derived(
    labelableId() && hiddenInputName == null ? `${labelableId()}-hidden-input` : undefined,
  );
  const singleSerializedValue = $derived.by(() => {
    if (freeSolo) return store.inputValue;
    const val = valueState.current;
    if (Array.isArray(val)) return '';
    if (val === null || val === undefined) return '';
    return store.getSerializedValue(val);
  });
  const multipleSerializedValues = $derived.by(() => {
    if (!multiple || !name) return [];
    const val = valueState.current;
    if (!Array.isArray(val) || val.length === 0) return [];
    return val.map((v) => store.getSerializedValue(v));
  });

  // Clear inline completion preview whenever controlled/external value changes
  $effect.pre(() => {
    void valueState.current;
    store.clearInlineInputValue();
  });

  function handleHiddenInputFocus(): void {
    if (store.inputInsidePopup) {
      store.triggerElement?.focus();
      return;
    }
    (store.inputElement ?? store.triggerElement)?.focus();
  }

  function handleHiddenInputChange(e: Event, expectedSerialized: string): void {
    if (!hiddenInputOwnsValue) {
      return;
    }
    const target = e.currentTarget as HTMLInputElement;
    if (e.defaultPrevented || disabled || readOnly) {
      target.value = expectedSerialized;
      return;
    }
    const rawText = target.value;
    if (freeSolo) {
      store.setInputValue(rawText, REASONS.none, e);
      return;
    }
    if (rawText !== expectedSerialized) {
      if (store.applyAutofill(rawText, e)) {
        return;
      }
    }
    target.value = expectedSerialized;
  }

  export function close(): void {
    store.setOpen(false, createChangeEventDetails(REASONS.imperativeAction));
  }

  export function unmount(): void {
    store.forceUnmount();
  }
</script>

{#if existingTree}
  <FloatingNode id={nodeId}>
    {@render children?.()}
  </FloatingNode>
{:else}
  <FloatingTree externalTree={store.floatingTreeRoot}>
    <FloatingNode id={nodeId}>
      {@render children?.()}
    </FloatingNode>
  </FloatingTree>
{/if}

<input
  {@attach hiddenInputAttachment}
  id={hiddenInputId}
  type={hiddenInputType}
  name={hiddenInputName}
  {form}
  autocomplete={autoComplete as any}
  value={singleSerializedValue}
  {disabled}
  readonly={readOnly || undefined}
  required={required && !hasMultipleSelection}
  tabindex={-1}
  aria-hidden="true"
  onfocus={handleHiddenInputFocus}
  oninvalid={handleHiddenInputInvalid}
  onchange={(e) => handleHiddenInputChange(e, singleSerializedValue)}
  oninput={(e) => handleHiddenInputChange(e, singleSerializedValue)}
  style={hiddenInputName ? hiddenInputStyle : hiddenOnlyStyle}
/>
{#each multipleSerializedValues as serialized, i (i)}
  <input type="hidden" {name} {form} value={serialized} {disabled} />
{/each}
