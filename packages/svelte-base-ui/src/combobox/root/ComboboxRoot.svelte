<script lang="ts" generics="Item = any, Multiple extends boolean = false">
  import { untrack } from 'svelte';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createUnmountAfterClose } from '../../internals/createUnmountAfterClose.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { useFormContext } from '../../internals/form-context/index.js';
  import { createLabelableId } from '../../internals/labelable-provider/index.js';
  import { visuallyHiddenInput } from '../../utils/visuallyHidden.js';
  import { serializeStyle } from '../../utils/style.js';
  import {
    createDismiss,
    createFloatingNodeId,
    FloatingNode,
    FloatingTree,
    useFloatingTree,
  } from '../../floating/index.js';
  import { ComboboxStore } from '../store/ComboboxStore.svelte.js';
  import { setComboboxRootContext } from '../ComboboxContext.svelte.js';
  import type { ComboboxRootChangeEventDetails, ComboboxRootProps } from '../types.js';

  let {
    items,
    filteredItems,
    filter,
    value = $bindable<(Multiple extends true ? any[] : any) | undefined>(),
    defaultValue,
    onValueChange,
    inputValue = $bindable<string | undefined>(),
    defaultInputValue,
    onInputValueChange,
    open = $bindable<boolean | undefined>(),
    defaultOpen = false,
    onOpenChange: onOpenChangeProp,
    onOpenChangeComplete,
    multiple = false as Multiple,
    isItemEqualToValue,
    itemToStringLabel,
    itemToStringValue,
    autoHighlight = false,
    highlightItemOnHover = true,
    openOnInputClick = true,
    inline = false,
    freeSolo = false,
    name: nameProp,
    id: idProp,
    disabled: disabledProp = false,
    readOnly = false,
    required = false,
    modal = false,
    limit = -1,
    children,
  }: ComboboxRootProps<Item, Multiple> = $props();

  const generatedId = $props.id();
  const fieldCtx = useFieldRootContext();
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

  const inputValueState = createControllableState<string>({
    prop: () => (freeSolo && inputValue === undefined && value !== undefined ? String(value) : inputValue),
    onPropWrite: (next) => {
      inputValue = next;
    },
    defaultValue: () => {
      if (defaultInputValue !== undefined) return defaultInputValue;
      const initVal = untrack(() => valueState.current);
      if (freeSolo && typeof initVal === 'string') return initVal;
      if (!multiple && initVal != null && initVal !== '') {
        return itemToStringLabel ? itemToStringLabel(initVal) : typeof initVal === 'string' ? initVal : '';
      }
      return '';
    },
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

  const store = new ComboboxStore({
    items: () => items,
    filteredItems: () => filteredItems,
    filter: () => filter,
    value: () => valueState.current,
    inputValue: () => inputValueState.current,
    open: () => openState.current,
    mounted: () => unmountLifecycle.mounted,
    transitionStatus: () => unmountLifecycle.transitionStatus,
    multiple: () => multiple,
    freeSolo: () => freeSolo,
    inline: () => inline,
    autoHighlight: () => autoHighlight,
    highlightItemOnHover: () => highlightItemOnHover,
    openOnInputClick: () => openOnInputClick,
    isItemEqualToValue: () => isItemEqualToValue,
    itemToStringLabel: () => itemToStringLabel,
    itemToStringValue: () => itemToStringValue,
    disabled: () => disabled,
    readOnly: () => readOnly,
    required: () => required,
    modal: () => modal,
    limit: () => limit,
    floatingId: () => `${generatedId}-listbox`,
    inputId: () => labelableId(),
    onValueChange(nextVal, details) {
      onValueChange?.(nextVal, details);
    },
    commitValue(nextVal) {
      valueState.set(nextVal);
      fieldCtx.setDirty(nextVal !== fieldCtx.validityData.initialValue);
      fieldCtx.setFilled(
        multiple
          ? Array.isArray(nextVal) && nextVal.length > 0
          : nextVal !== null && nextVal !== undefined && nextVal !== '',
      );
      formCtx.clearErrors(name);
      fieldCtx.validation.change(nextVal);
    },
    onInputValueChange(nextInput, details) {
      onInputValueChange?.(nextInput, details);
    },
    commitInputValue(nextInput) {
      inputValueState.set(nextInput);
    },
    onOpenChange(nextOpen: boolean, details: ComboboxRootChangeEventDetails) {
      onOpenChangeProp?.(nextOpen, details);
    },
    commitOpen(nextOpen: boolean) {
      openState.set(nextOpen);
    },
    onOpenChangeComplete(next) {
      onOpenChangeComplete?.(next);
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

  $effect.pre(() => {
    const val = valueState.current;
    fieldCtx.setFilled(
      multiple
        ? Array.isArray(val) && val.length > 0
        : val !== null && val !== undefined && val !== '',
    );
  });

  $effect.pre(() => {
    if (fieldCtx.validityData.initialValue === null && valueState.current !== undefined) {
      fieldCtx.validityData.initialValue = untrack(() => valueState.current);
    }
  });

  // Auto-highlight first match when typing or opening if autoHighlight is enabled
  $effect(() => {
    const _query = inputValueState.current;
    void _query;
    if (autoHighlight && (openState.current || inline)) {
      queueMicrotask(() => {
        if (openState.current || inline) {
          store.moveHighlight('first');
        }
      });
    }
  });

  const dismiss = createDismiss(store.floatingRootContext, {
    enabled: () => !disabled && !inline,
    outsidePressEvent: () => ({ mouse: 'sloppy', touch: 'sloppy' }),
    externalTree: existingTree ? undefined : store.floatingTreeRoot,
  });

  $effect.pre(() => {
    store.setFloatingInteractionProps(dismiss().floating ?? {});
  });

  const nodeId = createFloatingNodeId(
    `${generatedId}-node`,
    existingTree ? undefined : store.floatingTreeRoot,
  );

  setComboboxRootContext(store);

  const hiddenStyle = serializeStyle(visuallyHiddenInput);
  const serializedValues = $derived.by(() => {
    if (freeSolo) return [inputValueState.current];
    const val = valueState.current;
    if (multiple) {
      return Array.isArray(val) ? val.map((v) => store.getSerializedValue(v)) : [];
    }
    if (val === null || val === undefined) return [''];
    return [store.getSerializedValue(val)];
  });

  export function close(): void {
    store.setOpen(false, createChangeEventDetails(REASONS.imperativeAction));
  }

  export function unmount(): void {
    unmountLifecycle.forceUnmount();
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

{#if name && !freeSolo}
  {#each serializedValues as serialized, i (i)}
    <input
      type="text"
      {name}
      value={serialized}
      {disabled}
      {required}
      readonly
      tabindex={-1}
      aria-hidden="true"
      style={hiddenStyle}
    />
  {/each}
{/if}
