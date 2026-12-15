<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/createButton.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { contains } from '../../floating/index.js';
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
  import { ownerDocument } from '../../utils/owner.js';
  import { Timeout } from '../../utils/timeout.svelte.js';
  import type { Side } from '../../internals/createAnchorPositioning.svelte.js';
  import { isMouseWithinBounds, resolveAriaLabelledBy } from '../utils.js';
  import { useSelectRootContext } from '../SelectContext.svelte.js';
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
  const fieldCtx = useFieldRootContext();
  const labelableCtx = useLabelableContext();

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
  const timeoutMouseDown = Timeout.create();
  const selectedDelayTimeout = Timeout.create();
  let flushPendingMouseUpListener: (() => void) | null = null;

  $effect(() => {
    if (store.open) {
      flushPendingMouseUpListener?.();
      selectedDelayTimeout.start(SELECTED_DELAY, () => {
        store.selectionState.allowUnselectedMouseUp = true;
        store.selectionState.allowSelectedMouseUp = true;
      });
      return () => {
        selectedDelayTimeout.clear();
      };
    }

    store.selectionState.allowSelectedMouseUp = false;
    store.selectionState.allowUnselectedMouseUp = false;
    store.selectionState.dragY = 0;
    flushPendingMouseUpListener = null;
    timeoutMouseDown.clear();
    return undefined;
  });

  $effect(() => {
    return () => {
      timeoutFocus.clear();
      timeoutMouseDown.clear();
      selectedDelayTimeout.clear();
    };
  });

  function onkeydown(event: KeyboardEvent): void {
    if (disabled) return;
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
    if (isVirtualPointerEvent(event)) {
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

      const mouseUpTarget = mouseEvent.target as Element | null;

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

    const attachMouseUp = () => {
      flushPendingMouseUpListener = null;
      timeoutMouseDown.clear();
      doc.addEventListener('mouseup', handleMouseUp, { once: true });
    };
    flushPendingMouseUpListener = attachMouseUp;

    // Firefox can fire this upon mousedown
    timeoutMouseDown.start(0, attachMouseUp);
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
  const ariaControls = $derived(
    store.open ? (store.listElement?.id ?? store.popupElement?.id ?? store.floatingId) : undefined,
  );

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
      'aria-haspopup': 'listbox' as const,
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
