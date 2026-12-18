<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    contains,
    FloatingFocusManager,
    getTarget,
    isStationaryWebKitPointer,
    type InitialFocusProp,
    type InteractionType,
    type ReturnFocusProp,
  } from '../../floating/index.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import {
    FOCUSABLE_POPUP_PROPS,
    getDisabledMountTransitionStyles,
  } from '../../utils/popups/popupHelpers.js';
  import {
    useComboboxPositionerContext,
    useComboboxRootContext,
  } from '../ComboboxContext.svelte.js';
  import ComboboxInternalDismissButton from '../utils/ComboboxInternalDismissButton.svelte';
  import type { ComboboxPopupProps, ComboboxPopupState } from '../types.js';

  let {
    id: idProp,
    initialFocus,
    finalFocus,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxPopupProps = $props();

  const store = useComboboxRootContext();
  const positioner = useComboboxPositionerContext();

  let popupElement = $state.raw<HTMLElement | null>(null);

  createOpenChangeComplete({
    enabled: () => store.open,
    open: () => store.open,
    getElement: () => popupElement,
    onComplete() {
      if (store.open) {
        store.onOpenChangeComplete?.(true);
      }
    },
  });

  function normalizeFocusProp<T extends InitialFocusProp | ReturnFocusProp>(
    prop: ComboboxPopupProps['initialFocus'] | ComboboxPopupProps['finalFocus'],
  ): T {
    if (prop && typeof prop === 'object' && 'current' in prop) {
      return (() => prop.current) as unknown as T;
    }
    return prop as T;
  }

  const computedDefaultInitialFocus = $derived<InitialFocusProp>(
    store.inputInsidePopup || store.pendingFocusInputOnOpen
      ? (interactionType: InteractionType) => {
          store.pendingFocusInputOnOpen = false;
          return interactionType === 'touch' ? popupElement : store.inputElement;
        }
      : false,
  );

  const resolvedInitialFocus = $derived<InitialFocusProp>(
    initialFocus === undefined
      ? computedDefaultInitialFocus
      : normalizeFocusProp<InitialFocusProp>(initialFocus),
  );

  const resolvedFinalFocus = $derived<ReturnFocusProp>(
    finalFocus != null
      ? normalizeFocusProp<ReturnFocusProp>(finalFocus)
      : store.inputInsidePopup
        ? true
        : false,
  );

  const focusManagerModal = $derived(!store.inputInsidePopup || store.modal);

  function onfocus(event: FocusEvent): void {
    const target = getTarget(event) as Element | null;
    if (
      store.openMethod !== 'touch' &&
      (contains(store.listElement, target) || target === event.currentTarget)
    ) {
      store.inputElement?.focus();
    }
  }

  function onblur(event: FocusEvent): void {
    const relatedTarget = event.relatedTarget as Element | null;
    if (
      store.open &&
      store.inputInsidePopup &&
      relatedTarget != null &&
      !contains(store.positionerElement, relatedTarget) &&
      !contains(store.triggerElement, relatedTarget)
    ) {
      store.setOpen(false, createChangeEventDetails(REASONS.focusOut, event));
    }
  }

  function onpointermove(event: PointerEvent): void {
    if (isStationaryWebKitPointer(event)) return;
    if (event.pointerType !== 'touch') {
      store.pointerModality = true;
    }
  }

  function onpointerleave(event: PointerEvent): void {
    if (event.pointerType === 'touch' || !store.pointerModality) return;
    if (!store.keepHighlight) {
      store.setHighlightedEntry(null, 'pointer', event);
    }
  }

  function onpointerout(event: PointerEvent): void {
    if (event.pointerType === 'touch' || !store.pointerModality) return;
    const related = event.relatedTarget as Element | null;
    if (!store.keepHighlight && (!related || !contains(popupElement, related))) {
      store.setHighlightedEntry(null, 'pointer', event);
    }
  }

  const popupAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      popupElement = node;
      store.setPopupElement(node);
    });
    return () => {
      untrack(() => {
        if (popupElement === node) {
          popupElement = null;
          store.setPopupElement(null);
        }
      });
    };
  };

  const resolvedId = $derived(
    idProp ?? (store.inputInsidePopup ? store.defaultPopupId : undefined),
  );

  $effect.pre(() => {
    store.setPopupId(popupElement?.id || resolvedId);
    return () => {
      store.setPopupId(undefined);
    };
  });

  const componentState = $derived<ComboboxPopupState>({
    open: store.open,
    side: positioner.side,
    align: positioner.align,
    anchorHidden: positioner.anchorHidden,
    transitionStatus: store.transitionStatus,
    empty: store.isEmpty,
    instant: store.instantType,
  });

  const renderProps = $derived([
    store.floatingInteractionProps,
    {
      id: resolvedId,
      role: store.inputInsidePopup ? 'dialog' : 'presentation',
      ...(store.inputInsidePopup
        ? FOCUSABLE_POPUP_PROPS
        : { [Object.keys(FOCUSABLE_POPUP_PROPS)[0]!]: '' }),
      onfocus,
      onblur,
      onpointermove,
      onpointerleave,
      onpointerout,
    },
    getDisabledMountTransitionStyles(store.transitionStatus),
    restProps,
  ]);
</script>

<FloatingFocusManager
  context={store.floatingRootContext}
  disabled={!store.mounted}
  modal={focusManagerModal}
  openInteractionType={store.openMethod}
  initialFocus={resolvedInitialFocus}
  returnFocus={resolvedFinalFocus}
  getInsideElements={() => {
    const inputLabels =
      !store.inputInsidePopup && store.inputElement?.labels
        ? Array.from(store.inputElement.labels)
        : [];
    return [
      store.startDismissElement,
      store.endDismissElement,
      store.chipsElement,
      store.clearElement,
      ...inputLabels,
    ];
  }}
>
  <Render
    defaultTagName="div"
    {render}
    state={componentState}
    stateAttributesMapping={popupTransitionStateMapping}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={popupAttachment}
    props={renderProps}
  >
    {@render children?.()}
  </Render>
  {#if focusManagerModal}
    <ComboboxInternalDismissButton position="end" />
  {/if}
</FloatingFocusManager>
