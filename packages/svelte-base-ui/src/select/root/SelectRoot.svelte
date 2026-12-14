<script lang="ts" generics="Value = any, Multiple extends boolean = false">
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
  import { SelectStore } from '../store/SelectStore.svelte.js';
  import { setSelectRootContext } from '../SelectContext.svelte.js';
  import type { SelectRootChangeEventDetails, SelectRootProps } from '../types.js';

  let {
    value = $bindable<(Multiple extends true ? Value[] : Value | null) | undefined>(),
    defaultValue,
    onValueChange,
    open = $bindable<boolean | undefined>(),
    defaultOpen = false,
    onOpenChange: onOpenChangeProp,
    onOpenChangeComplete,
    multiple = false as Multiple,
    items,
    isItemEqualToValue,
    itemToStringLabel,
    itemToStringValue,
    name: nameProp,
    id: idProp,
    disabled: disabledProp = false,
    readOnly = false,
    required = false,
    modal = true,
    highlightItemOnHover = true,
    children,
  }: SelectRootProps<Value, Multiple> = $props();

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

  const valueState = createControllableState<any>({
    prop: () => value,
    onPropWrite: (next) => {
      value = next;
    },
    defaultValue: () => (defaultValue !== undefined ? defaultValue : multiple ? [] : null),
    name: 'Select',
    state: 'value',
  });

  const openState = createControllableState<boolean>({
    prop: () => open,
    onPropWrite: (next) => {
      open = next;
    },
    defaultValue: () => defaultOpen,
    name: 'Select',
    state: 'open',
  });

  let unmountLifecycle: ReturnType<typeof createUnmountAfterClose>;

  const store = new SelectStore({
    value: () => valueState.current,
    open: () => openState.current,
    mounted: () => unmountLifecycle.mounted,
    transitionStatus: () => unmountLifecycle.transitionStatus,
    multiple: () => multiple,
    items: () => items,
    isItemEqualToValue: () => isItemEqualToValue,
    itemToStringLabel: () => itemToStringLabel,
    itemToStringValue: () => itemToStringValue,
    disabled: () => disabled,
    readOnly: () => readOnly,
    required: () => required,
    modal: () => modal,
    highlightItemOnHover: () => highlightItemOnHover,
    floatingId: () => `${generatedId}-popup`,
    onValueChange(nextVal, details) {
      onValueChange?.(nextVal, details);
    },
    commitValue(nextVal) {
      valueState.set(nextVal);
      fieldCtx.setDirty(nextVal !== fieldCtx.validityData.initialValue);
      fieldCtx.setFilled(
        multiple ? Array.isArray(nextVal) && nextVal.length > 0 : nextVal !== null && nextVal !== undefined && nextVal !== '',
      );
      formCtx.clearErrors(name);
      fieldCtx.validation.change(nextVal);
    },
    onOpenChange(nextOpen: boolean, details: SelectRootChangeEventDetails) {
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
    open: () => openState.current,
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
      multiple ? Array.isArray(val) && val.length > 0 : val !== null && val !== undefined && val !== '',
    );
  });

  $effect.pre(() => {
    if (fieldCtx.validityData.initialValue === null && valueState.current !== undefined) {
      fieldCtx.validityData.initialValue = untrack(() => valueState.current);
    }
  });

  const dismiss = createDismiss(store.floatingRootContext, {
    enabled: () => !disabled,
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

  setSelectRootContext(store);

  const hiddenStyle = serializeStyle(visuallyHiddenInput);
  const serializedValues = $derived.by(() => {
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

{#if name}
  {#each serializedValues as serialized, i (i)}
    <input
      type="text"
      id={i === 0 ? `${labelableId()}-hidden-input` : undefined}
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
