<script lang="ts" generics="Value, Multiple extends boolean | undefined = false">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createUnmountAfterClose } from '../../internals/createUnmountAfterClose.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { isSelectedValueDirty } from '../../internals/itemEquality.js';
  import { stringifyAsValue } from '../../internals/resolveValueLabel.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    createRegisterFieldControl,
    useFieldRootContext,
  } from '../../internals/field-root-context/index.js';
  import { useFormContext } from '../../internals/form-context/index.js';
  import { createLabelableId } from '../../internals/labelable-provider/index.js';
  import { mergeProps } from '../../merge-props/index.js';
  import { visuallyHidden, visuallyHiddenInput } from '../../utils/visuallyHidden.js';
  import { serializeStyle } from '../../utils/style.js';
  import { createOpenInteractionType } from '../../utils/popups/createOpenInteractionType.svelte.js';
  import {
    createClick,
    createDismiss,
    createFloatingNodeId,
    createTypeahead,
    FloatingNode,
    FloatingTree,
    useFloatingTree,
  } from '../../floating/index.js';
  import { SelectStore } from '../store/SelectStore.svelte.js';
  import { setSelectRootContext } from '../SelectContext.svelte.js';
  import type { SelectRootChangeEventDetails, SelectRootProps } from '../types.js';

  const EMPTY_ARRAY: readonly any[] = [];

  let {
    value = $bindable<(Multiple extends true ? readonly Value[] : Value) | null | undefined>(),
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
    form,
    autoComplete,
    inputRef = $bindable<HTMLInputElement | null | undefined>(),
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
  const name = $derived(fieldCtx.name ?? nameProp);

  const labelableId = createLabelableId({
    id: () => idProp,
    defaultId: generatedId,
  });

  const valueState = createControllableState<any>({
    prop: () => value,
    onPropWrite: (next) => {
      value = next;
    },
    defaultValue: () => (multiple ? (defaultValue ?? EMPTY_ARRAY) : (defaultValue ?? null)),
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
    multiple: () => Boolean(multiple),
    items: () => items,
    isItemEqualToValue: () => isItemEqualToValue,
    itemToStringLabel: () => itemToStringLabel,
    itemToStringValue: () => itemToStringValue,
    disabled: () => disabled,
    readOnly: () => readOnly,
    required: () => required,
    modal: () => modal,
    highlightItemOnHover: () => highlightItemOnHover,
    floatingId: () => `${labelableId()}-list`,
    triggerId: () => labelableId(),
    onValueChange(nextVal, details) {
      onValueChange?.(nextVal, details);
    },
    commitValue(nextVal) {
      valueState.set(nextVal);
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
    onCloseBlurField() {
      fieldCtx.setTouched(true);
      fieldCtx.setFocused(false);
      if (fieldCtx.validationMode === 'onBlur') {
        fieldCtx.validation.commit(valueState.current);
      }
    },
  });

  unmountLifecycle = createUnmountAfterClose({
    open: () => openState.current,
    getElement: () => store.popupElement ?? store.positionerElement,
    preventUnmountOnClose: () => store.preventUnmountingOnClose,
    setPreventUnmountOnClose: (val) => store.setPreventUnmountingOnClose(val),
    onUnmount() {
      store.clearAfterUnmount();
      onOpenChangeComplete?.(false);
    },
  });

  const serializedValue = $derived.by(() => {
    if (multiple) {
      return '';
    }
    return stringifyAsValue(valueState.current, itemToStringValue);
  });

  const fieldStringValue = $derived.by(() => {
    const val = valueState.current;
    if (multiple && Array.isArray(val)) {
      return val.map((v) => stringifyAsValue(v, itemToStringValue));
    }
    return stringifyAsValue(val, itemToStringValue);
  });

  $effect.pre(() => {
    fieldCtx.setFilled(store.hasSelectedValue);
  });

  // Highlight selected or first option when opened (mirrors upstream useListNavigation in SelectRoot)
  $effect(() => {
    if (openState.current && store.positionerElement) {
      if (!store.highlightedElement && store.getConnectedItems().length > 0) {
        store.highlightSelectedOrFirst(true);
      } else {
        queueMicrotask(() => {
          if (store.open && !store.highlightedElement) {
            store.highlightSelectedOrFirst(true);
          }
        });
      }
    }
  });

  // Run post-DOM-commit (matching upstream `useEffect` in `SelectRoot.tsx`) so the hidden
  // `<input value={serializedValue}>` has already been updated before validation inspects it.
  let prevValidatedValue = untrack(() => valueState.current);
  $effect(() => {
    const current = valueState.current;
    if (prevValidatedValue !== current) {
      prevValidatedValue = current;
      untrack(() => {
        formCtx.clearErrors(name);
        fieldCtx.setDirty(
          isSelectedValueDirty(current, fieldCtx.validityData.initialValue, store.getComparer()),
        );
        fieldCtx.validation.change(current);
      });
    } else {
      prevValidatedValue = current;
    }
  });

  const interactionTracker = createOpenInteractionType(
    () => openState.current,
    (type) => {
      if (type != null) {
        store.openMethod = type;
      }
    },
  );

  const click = createClick(store.floatingRootContext, {
    enabled: () => !disabled,
    event: () => 'mousedown',
  });

  const dismiss = createDismiss(store.floatingRootContext, {
    enabled: () => !disabled,
    outsidePressEvent: () => ({ mouse: 'sloppy', touch: 'sloppy' }),
    externalTree: existingTree ? undefined : store.floatingTreeRoot,
  });

  const typeahead = createTypeahead(store.floatingRootContext, {
    enabled: () => !disabled && (openState.current || (!readOnly && !multiple)),
    listRef: () => store.getItemLabels(),
    activeIndex: () => store.getActiveIndex(),
    selectedIndex: () => store.getSelectedIndex(),
    disabledIndices: () => (index: number) => store.isItemDisabledAt(index),
    onMatch(index, event) {
      if (openState.current) {
        store.highlightIndex(index, true);
      } else {
        const matchedVal = store.getItemValueAt(index);
        store.setValue(matchedVal, createChangeEventDetails(REASONS.none, event));
      }
    },
    onTyping(typing) {
      store.setIsTyping(typing);
    },
  });

  $effect.pre(() => {
    const t = typeahead();
    const d = dismiss();
    const c = click();
    store.setTriggerInteractionProps(
      mergeProps(
        t.reference ?? {},
        d.reference ?? {},
        c.reference ?? {},
        interactionTracker.triggerProps,
      ),
    );
    store.setFloatingInteractionProps(mergeProps(t.floating ?? {}, d.floating ?? {}));
  });

  const nodeId = createFloatingNodeId(
    `${generatedId}-node`,
    existingTree ? undefined : store.floatingTreeRoot,
  );

  const fieldControlRef: { current: HTMLElement | null } = { current: null };
  $effect.pre(() => {
    fieldControlRef.current = store.triggerElement;
  });

  createRegisterFieldControl({
    controlRef: fieldControlRef,
    id: () => labelableId(),
    name: () => nameProp,
    value: () => valueState.current,
    getFormValue: () => fieldStringValue,
    enabled: () => !disabled,
  });

  const hiddenInputAttachment: Attachment<HTMLInputElement> = (node) => {
    fieldCtx.validation.inputRef.current = node;
    untrack(() => {
      inputRef = node;
    });
    return () => {
      if (fieldCtx.validation.inputRef.current === node) {
        fieldCtx.validation.inputRef.current = null;
      }
      untrack(() => {
        if (inputRef === node) {
          inputRef = null;
        }
      });
    };
  };

  setSelectRootContext(store);

  const hiddenInputName = $derived(multiple ? undefined : name);
  const hiddenInputId = $derived(
    labelableId() && hiddenInputName == null ? `${labelableId()}-hidden-input` : undefined,
  );
  const hiddenInputStyle = $derived(
    serializeStyle(name ? visuallyHiddenInput : visuallyHidden),
  );

  const multipleHiddenValues = $derived.by(() => {
    const val = valueState.current;
    if (!multiple || !Array.isArray(val) || !name) {
      return [];
    }
    return val.map((v) => stringifyAsValue(v, itemToStringValue));
  });

  function handleHiddenInputChange(event: Event): void {
    const target = event.currentTarget as HTMLInputElement;
    if (event.defaultPrevented || disabled || readOnly) {
      target.value = serializedValue;
      return;
    }
    store.handleAutofill(target.value, event);
    // Keep controlled DOM value aligned until/unless autofill commits a new value
    if (target.value !== serializedValue) {
      queueMicrotask(() => {
        if (target.value !== serializedValue) {
          target.value = serializedValue;
        }
      });
    }
  }

  const hiddenInputValidationProps = $derived<Record<string, any>>(
    fieldCtx.validation.getValidationProps(disabled, {
      onfocus() {
        store.triggerElement?.focus({
          focusVisible: true,
        } as Parameters<HTMLElement['focus']>[0]);
      },
      onchange: handleHiddenInputChange,
    }),
  );

  export function close(): void {
    if (store.open) {
      store.setOpen(false, createChangeEventDetails(REASONS.imperativeAction));
    }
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

<input
  {@attach hiddenInputAttachment}
  {...hiddenInputValidationProps}
  id={hiddenInputId}
  {form}
  name={hiddenInputName}
  autocomplete={autoComplete as any}
  value={serializedValue}
  {disabled}
  required={required && !(multiple && store.hasSelectedValue)}
  readonly={readOnly}
  tabindex={-1}
  aria-hidden="true"
  style={hiddenInputStyle}
/>

{#each multipleHiddenValues as currentSerializedValue, i (`${currentSerializedValue}-${i}`)}
  <input
    type="hidden"
    {form}
    {name}
    value={currentSerializedValue}
    {disabled}
  />
{/each}
