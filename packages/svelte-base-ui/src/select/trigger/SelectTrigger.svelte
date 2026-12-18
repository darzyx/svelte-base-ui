<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/createButton.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { NOOP } from '../../internals/noop.js';
  import { REASONS } from '../../internals/reasons.js';
  import { contains, getFloatingFocusElement, getTarget } from '../../floating/index.js';
  import { isVirtualClick, isVirtualPointerEvent } from '../../floating/utils/event.js';
  import {
    createSetFieldFocused,
    useFieldRootContext,
  } from '../../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../../internals/field-constants/index.js';
  import {
    createLabelableId,
    useLabelableContext,
  } from '../../internals/labelable-provider/index.js';
  import { pressableTriggerOpenStateMapping } from '../../utils/popupStateMapping.js';
  import { addEventListener } from '../../utils/addEventListener.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { Timeout } from '../../utils/timeout.svelte.js';
  import type { Side } from '../../internals/createAnchorPositioning.svelte.js';
  import type { BaseUIEvent } from '../../types/index.js';
  import { isMouseWithinBounds, resolveAriaLabelledBy } from '../utils.js';
  import { useSelectRootContext } from '../SelectContext.svelte.js';
  import { useSelectFilterRuntimeForStore } from '../filter/SelectFilterState.svelte.js';
  import { createSelectFilterKeyDown, isTypingKey } from '../filter/selectFilterKeyDown.js';
  import type { SelectTriggerProps, SelectTriggerState } from '../types.js';

  const SELECTED_DELAY = 400;

  const stateAttributesMapping = {
    ...pressableTriggerOpenStateMapping,
    ...fieldValidityMapping,
    popupSide(side: Side | null) {
      return side ? { 'data-popup-side': side } : null;
    },
    value: () => null,
  };

  let {
    id: idProp,
    disabled: disabledProp = false,
    nativeButton = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectTriggerProps = $props();

  const store = useSelectRootContext();
  const filterRuntime = useSelectFilterRuntimeForStore(store);
  const isFilterable = filterRuntime !== null;
  const fieldCtx = useFieldRootContext();
  const labelableCtx = useLabelableContext();

  const handleFilterInputKeyDown = isFilterable
    ? createSelectFilterKeyDown({
        store,
        // The trigger only relays vertical arrows, which navigate regardless of input text.
        getHasValue: () => false,
      })
    : null;

  const getTriggerId = createLabelableId({
    id: () => idProp,
    defaultId: store.triggerId,
  });

  const resolvedId = $derived(idProp ?? store.triggerId);
  const disabled = $derived(disabledProp || store.disabled || fieldCtx.disabled);
  const placeholder = $derived(!store.hasSelectedValue);
  const popupSide = $derived<Side | null>(
    store.mounted && store.positionerElement ? store.popupSide : null,
  );

  let triggerElement = $state.raw<HTMLElement | null>(null);
  let openingViaMouseDown = false;

  const setFocused = createSetFieldFocused(
    () => disabled,
    () => triggerElement,
  );

  const button = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  const timeoutFocus = Timeout.create();
  const selectedDelayTimeout = Timeout.create();
  let removeMouseUpListener: () => void = NOOP;

  $effect(() => {
    if (store.open) {
      selectedDelayTimeout.start(SELECTED_DELAY, () => {
        store.selectionState.allowUnselectedMouseUp = true;
        store.selectionState.allowSelectedMouseUp = true;
      });
      return () => {
        selectedDelayTimeout.clear();
        removeMouseUpListener();
        removeMouseUpListener = NOOP;
      };
    }

    store.selectionState.allowSelectedMouseUp = false;
    store.selectionState.allowUnselectedMouseUp = false;
    store.selectionState.dragY = 0;
    return undefined;
  });

  $effect(() => {
    return () => {
      timeoutFocus.clear();
      selectedDelayTimeout.clear();
      removeMouseUpListener();
      removeMouseUpListener = NOOP;
    };
  });

  function onkeydown(event: BaseUIEvent<KeyboardEvent>): void {
    if (disabled) return;

    // Filterable trigger relay: while open, hand arrow keys and typing directly to the input.
    if (filterRuntime && store.open && filterRuntime.focusOwner) {
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        filterRuntime.focusOwner.focus({ preventScroll: true });
        handleFilterInputKeyDown?.(event);
        event.preventDefault();
        event.preventBaseUIHandler?.();
        return;
      }
      if (isTypingKey(event)) {
        filterRuntime.focusOwner.focus({ preventScroll: true });
        return;
      }
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!store.open) {
        store.openMethod = 'keyboard';
        store.setOpenHighlightFallback(event.key === 'ArrowUp' ? 'last' : 'first');
        store.setOpen(
          true,
          createChangeEventDetails(
            REASONS.listNavigation,
            event,
            event.currentTarget as HTMLElement,
          ),
        );
      }
    }
  }

  function onfocus(event: FocusEvent): void {
    setFocused(true);

    // The popup element shouldn't obscure the focused trigger, unless this focus was
    // triggered synchronously by the mousedown that is opening the popup.
    if (!openingViaMouseDown && store.open && store.alignItemWithTriggerActive) {
      store.setOpen(false, createChangeEventDetails(REASONS.none, event));
    }

    timeoutFocus.start(0, () => {
      store.setForceMount(true);
    });
  }

  function onblur(event: FocusEvent): void {
    const next = event.relatedTarget as Element | null;
    if (contains(store.popupElement, next) || contains(store.positionerElement, next)) {
      return;
    }
    fieldCtx.setTouched(true);
    setFocused(false);
    if (fieldCtx.validationMode === 'onBlur') {
      fieldCtx.validation.commit(store.value);
    }
  }

  function onpointerdown(event: PointerEvent): void {
    if (disabled) return;
    const isVirtual = isVirtualPointerEvent(event);
    if (filterRuntime) {
      filterRuntime.virtualPress = isVirtual;
    }
    if (isVirtual) {
      store.setOpenHighlightFallback('first');
    } else {
      store.setOpenHighlightFallback(null);
    }
  }

  function onclick(event: MouseEvent): void {
    if (disabled) return;
    if (isVirtualClick(event)) {
      store.setOpenHighlightFallback('first');
    }
  }

  function onmousedown(event: MouseEvent): void {
    if (disabled || store.open) {
      return;
    }

    openingViaMouseDown = true;
    queueMicrotask(() => {
      openingViaMouseDown = false;
    });

    const doc = ownerDocument(event.currentTarget as Element);

    function handleMouseUp(mouseEvent: MouseEvent): void {
      if (!triggerElement) {
        return;
      }

      const mouseUpTarget = getTarget(mouseEvent) as Element | null;

      if (
        contains(triggerElement, mouseUpTarget) ||
        contains(store.positionerElement, mouseUpTarget)
      ) {
        return;
      }

      if (isMouseWithinBounds(mouseEvent, triggerElement)) {
        return;
      }

      store.setOpen(false, createChangeEventDetails(REASONS.cancelOpen, mouseEvent));
    }

    // Attach synchronously so a fast click consumes the `{ once: true }` listener immediately
    // instead of leaving an unrelated mouseup listener dangling (#6048, #5951).
    removeMouseUpListener();
    removeMouseUpListener = addEventListener(doc, 'mouseup', handleMouseUp, { once: true });
  }

  const triggerAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      triggerElement = node;
      store.setTriggerElement(node);
    });
    const cleanupButton = button.buttonAttachment(node);
    return () => {
      cleanupButton?.();
      untrack(() => {
        if (triggerElement === node) {
          triggerElement = null;
        }
        if (store.triggerElement === node) {
          store.setTriggerElement(null);
        }
      });
    };
  };

  const labelledBy = $derived(resolveAriaLabelledBy(labelableCtx.labelId, store.labelId));
  const ariaControls = $derived.by(() => {
    if (!store.open) {
      return undefined;
    }
    if (isFilterable) {
      return (
        getFloatingFocusElement(store.positionerElement)?.id ||
        store.popupElement?.id ||
        `${store.triggerId}-popup`
      );
    }
    return store.listElement?.id ?? store.popupElement?.id ?? store.floatingId;
  });

  // Sync explicit idProp with labelable context
  $effect.pre(() => {
    void getTriggerId();
  });

  const componentState = $derived<SelectTriggerState>({
    ...fieldCtx.state,
    open: store.open,
    disabled,
    value: store.value,
    readOnly: store.readOnly,
    popupSide,
    placeholder,
  });

  const renderProps = $derived([
    store.triggerInteractionProps,
    {
      id: resolvedId,
      role: 'combobox',
      'aria-haspopup': isFilterable ? ('dialog' as const) : ('listbox' as const),
      'aria-expanded': store.open ? 'true' : 'false',
      'aria-controls': ariaControls,
      'aria-labelledby': labelledBy,
      'aria-required': store.required ? 'true' : undefined,
      'aria-readonly': store.readOnly ? 'true' : undefined,
      tabindex: disabled ? -1 : 0,
      onkeydown,
      onfocus,
      onblur,
      onpointerdown,
      onclick,
      onmousedown,
    },
    restProps,
    button.getButtonProps,
    (props: Record<string, any>) => {
      const validated = fieldCtx.validation.getValidationProps(disabled, props);
      // Ensure nested button helpers never overwrite the combobox role
      validated.role = 'combobox';
      return validated;
    },
  ]);
</script>

<Render
  defaultTagName="button"
  {render}
  state={componentState}
  {stateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={triggerAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
