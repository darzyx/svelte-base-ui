<script lang="ts" generics="Value, Multiple extends boolean | undefined = false">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createUnmountAfterClose } from '../../internals/createUnmountAfterClose.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { getHiddenInputType } from '../../internals/getHiddenInputType.js';
  import { handleHiddenInputInvalid } from '../../internals/handleHiddenInputInvalid.js';
  import { isSelectedValueDirty } from '../../internals/itemEquality.js';
  import { stringifyAsValue } from '../../internals/resolveValueLabel.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    createRegisterFieldControl,
    DEFAULT_FIELD_ROOT_CONTEXT,
    useFieldRootContext,
  } from '../../internals/field-root-context/index.js';
  import { useFormContext } from '../../internals/form-context/index.js';
  import { createLabelableId } from '../../internals/labelable-provider/index.js';
  import { mergeProps } from '../../merge-props/index.js';
  import { visuallyHiddenInput, visuallyHiddenInputPinned } from '../../utils/visuallyHidden.js';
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
  import {
    SelectFilterRuntime,
    setSelectFilterProviderContext,
    setSelectFilterRuntime,
    useSelectFilterProviderContext,
    useSelectFilterRuntime,
  } from '../filter/SelectFilterState.svelte.js';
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
    onItemHighlighted,
    children,
  }: SelectRootProps<Value, Multiple> = $props();

  const generatedId = $props.id();
  const fieldCtx = useFieldRootContext();
  const inField = fieldCtx !== DEFAULT_FIELD_ROOT_CONTEXT;
  const hasInputRef = untrack(() => inputRef !== undefined);
  const formCtx = useFormContext();
  const existingTree = useFloatingTree();

  // Consume any enclosing `<Select.FilterProvider>` and clear it so nested plain selects stay unfiltered.
  const filterProvider = useSelectFilterProviderContext();
  const parentFilterRuntime = useSelectFilterRuntime(true);
  const isFilterable = filterProvider !== null;
  if (isFilterable) {
    setSelectFilterProviderContext(null);
  }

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
    openProp: () => open,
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
    filterable: () => isFilterable,
    allowEscape: () => (isFilterable ? !filterProvider!.autoHighlight : false),
    resetOnPointerLeave: () => (isFilterable ? filterProvider!.autoHighlight !== 'always' : true),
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
    onItemHighlighted(itemValue, details) {
      onItemHighlighted?.(itemValue, details);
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

  if (filterProvider) {
    const runtime = new SelectFilterRuntime(
      store,
      filterProvider,
      parentFilterRuntime,
      `${untrack(() => labelableId())}-list`,
    );
    setSelectFilterRuntime(runtime);
  }

  // Sync controlled `open` prop changes so external updates clear stale `instantType` / `keyboardOpen`.
  $effect.pre(() => {
    store.syncOpenProp(open);
  });

  // Keep `selectionAnchor` synced with `value` while closed or while opening before the open
  // transition settles (#6549), and freeze it once open settles so selecting/deselecting doesn't
  // jump list navigation (#6462).
  let prevAnchorOpen = untrack(() => openState.current);
  $effect.pre(() => {
    const isOpen = openState.current;
    const status = unmountLifecycle.transitionStatus;
    const currentValue = valueState.current;
    const justOpened = isOpen && !prevAnchorOpen;
    prevAnchorOpen = isOpen;

    if (!isOpen || status !== undefined || justOpened) {
      store.syncSelectionAnchor(currentValue);
    }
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

  // Highlight selected or first option when opened (mirrors upstream useListNavigation in SelectRoot).
  // Re-runs on every `open` transition from `false -> true` (including reopens during an exit
  // animation when the previous highlight was still retained).
  let prevHighlightOpen = false;
  $effect(() => {
    const isOpen = openState.current;
    const posEl = store.positionerElement;
    if (!isOpen || !posEl) {
      prevHighlightOpen = isOpen;
      return;
    }

    const justOpened = !prevHighlightOpen;
    prevHighlightOpen = true;

    untrack(() => {
      if (justOpened || !store.highlightedElement) {
        if (store.getConnectedItems().length > 0) {
          store.highlightSelectedOrFirst(!isFilterable);
        } else {
          queueMicrotask(() => {
            if (store.open && (justOpened || !store.highlightedElement)) {
              store.highlightSelectedOrFirst(!isFilterable);
            }
          });
        }
      }
    });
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
    // Typeahead on an open popup only moves the highlight, so it remains available while
    // `readOnly`. In an open filterable select the input owns typing, so typeahead would race
    // the filter query.
    enabled: () => !disabled && (openState.current ? !isFilterable : !readOnly && !multiple),
    listRef: () => store.getItemLabels(),
    activeIndex: () => store.getActiveIndex(),
    selectedIndex: () => store.getSelectedIndex(),
    disabledIndices: () => (index: number) => store.isItemDisabledAt(index),
    onMatch(index, event) {
      if (openState.current) {
        store.highlightIndex(index, !isFilterable, true, REASONS.keyboard, event);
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
    // Keys typed in a filterable select's input bubble to the popup, including while it
    // animates out when typeahead is enabled for the closed trigger.
    store.setFloatingInteractionProps(
      mergeProps(isFilterable ? {} : (t.floating ?? {}), d.floating ?? {}),
    );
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
  const hiddenInputType = $derived(
    getHiddenInputType(inField, name, autoComplete, required, hasInputRef),
  );
  const hiddenInputStyle = $derived(
    serializeStyle(name ? visuallyHiddenInput : visuallyHiddenInputPinned),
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
    mergeProps(
      fieldCtx.validation.getValidationProps(disabled, {
        onfocus() {
          store.triggerElement?.focus({
            focusVisible: true,
          } as Parameters<HTMLElement['focus']>[0]);
        },
        onchange: handleHiddenInputChange,
      }),
      {
        oninvalid(event: Event) {
          handleHiddenInputInvalid(event as Event & { currentTarget: HTMLInputElement });
        },
      },
    ),
  );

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

<input
  {@attach hiddenInputAttachment}
  {...hiddenInputValidationProps}
  id={hiddenInputId}
  type={hiddenInputType}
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
  <input type="hidden" {form} {name} value={currentSerializedValue} {disabled} />
{/each}
