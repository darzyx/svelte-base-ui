<script lang="ts" generics="Item = any, Multiple extends boolean = false">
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
    useFieldRootContext,
  } from '../../internals/field-root-context/index.js';
  import { useFormContext } from '../../internals/form-context/index.js';
  import { createLabelableId } from '../../internals/labelable-provider/index.js';
  import { visuallyHiddenInput } from '../../utils/visuallyHidden.js';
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
    autoComplete,
    isItemEqualToValue,
    itemToStringLabel,
    itemToStringValue,
    autoHighlight = false,
    highlightItemOnHover = true,
    openOnInputClick = true,
    loopFocus = true,
    inline = false,
    freeSolo = false,
    ariaAutoCompleteMode = 'list',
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

  const hasExternalInputValue = untrack(() => inputValue !== undefined);
  const inputValueState = createControllableState<string>({
    prop: () => inputValue,
    onPropWrite: (next) => {
      inputValue = next;
    },
    defaultValue: () => {
      if (defaultInputValue !== undefined) return defaultInputValue;
      const initVal = untrack(() => valueState.current);
      if (freeSolo && typeof initVal === 'string') return initVal;
      if (!multiple && initVal != null && initVal !== '') {
        return stringifyAsLabel(initVal, itemToStringLabel);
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
    inputValue: () =>
      freeSolo && !hasExternalInputValue ? String(valueState.current ?? '') : inputValueState.current,
    open: () => openState.current,
    mounted: () => unmountLifecycle.mounted,
    transitionStatus: () => unmountLifecycle.transitionStatus,
    multiple: () => multiple,
    freeSolo: () => freeSolo,
    ariaAutoCompleteMode: () => ariaAutoCompleteMode,
    loopFocus: () => loopFocus,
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
    name: () => name,
    onValueChange(nextVal, details) {
      onValueChange?.(nextVal, details);
    },
    commitValue(nextVal) {
      const accepted = valueState.set(nextVal);
      if (!accepted) {
        return false;
      }
      fieldCtx.setDirty(!defaultItemEquality(nextVal, fieldCtx.validityData.initialValue));
      fieldCtx.setFilled(
        multiple
          ? Array.isArray(nextVal) && nextVal.length > 0
          : nextVal !== null && nextVal !== undefined && nextVal !== '',
      );
      formCtx.clearErrors(name);
      fieldCtx.validation.change(nextVal);
      return true;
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
    const _query = store.inputValue;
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
    store.setFloatingInteractionProps(dismiss().floating ?? {});
  });

  const nodeId = createFloatingNodeId(
    `${generatedId}-node`,
    existingTree ? undefined : store.floatingTreeRoot,
  );

  // Sync inputValue when a controlled value prop changes externally (single non-freeSolo Combobox)
  let prevExternalValue = untrack(() => valueState.current);
  $effect.pre(() => {
    const currentVal = valueState.current;
    if (!defaultItemEquality(currentVal, prevExternalValue)) {
      prevExternalValue = currentVal;
      if (!freeSolo && !multiple && !inputValueState.isControlled) {
        const expectedLabel = currentVal != null ? store.getItemLabel(currentVal) : '';
        if (untrack(() => inputValueState.current) !== expectedLabel) {
          inputValueState.set(expectedLabel);
        }
      }
    }
  });

  const fieldControlRef: { current: HTMLElement | null } = { current: null };
  $effect.pre(() => {
    fieldControlRef.current = store.inputElement;
  });

  createRegisterFieldControl({
    controlRef: fieldControlRef,
    id: () => labelableId(),
    name: () => name,
    value: () => valueState.current,
  });

  const hiddenInputAttachment: Attachment<HTMLInputElement> = (node) => {
    fieldCtx.validation.inputRef.current = node;
    return () => {
      if (fieldCtx.validation.inputRef.current === node) {
        fieldCtx.validation.inputRef.current = null;
      }
    };
  };

  setComboboxRootContext(store);

  const hiddenStyle = serializeStyle(visuallyHiddenInput);
  const showHiddenInput = $derived(!freeSolo && Boolean(name || required || fieldCtx.name));
  const serializedValues = $derived.by(() => {
    if (freeSolo) return [store.inputValue];
    const val = valueState.current;
    if (multiple) {
      if (!Array.isArray(val) || val.length === 0) return required ? [''] : [];
      return val.map((v) => store.getSerializedValue(v));
    }
    if (val === null || val === undefined) return [''];
    return [store.getSerializedValue(val)];
  });

  // Clear inline completion preview whenever controlled/external value changes
  $effect.pre(() => {
    void valueState.current;
    store.clearInlineInputValue();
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

{#if showHiddenInput}
  {#each serializedValues as serialized, i (i)}
    <input
      {@attach i === 0 ? hiddenInputAttachment : undefined}
      type="text"
      {name}
      autocomplete={autoComplete as any}
      value={serialized}
      {disabled}
      required={i === 0 ? required : undefined}
      tabindex={-1}
      aria-hidden="true"
      onfocus={() => store.inputElement?.focus()}
      oninput={(e) => {
        (e.currentTarget as HTMLInputElement).value = serialized;
      }}
      style={hiddenStyle}
    />
  {/each}
{/if}
