<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { contains } from '../../floating/index.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import { getDisabledMountTransitionStyles } from '../../utils/popups/popupHelpers.js';
  import {
    useComboboxPositionerContext,
    useComboboxRootContext,
  } from '../ComboboxContext.svelte.js';
  import type { ComboboxPopupProps, ComboboxPopupState } from '../types.js';

  let {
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

  function onmousedown(event: MouseEvent): void {
    // Keep focus inside Combobox.Input when clicking options in the popup
    event.preventDefault();
  }

  function onfocusout(event: FocusEvent): void {
    if (!store.open || store.inline) return;
    const next = event.relatedTarget as Element | null;
    const staysInside =
      next != null &&
      (contains(store.popupElement, next) ||
        contains(store.positionerElement, next) ||
        contains(store.inputElement, next) ||
        contains(store.triggerElement, next));
    if (!staysInside) {
      store.setOpen(false, createChangeEventDetails(REASONS.focusOut, event));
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

  const componentState = $derived<ComboboxPopupState>({
    open: store.open,
    side: positioner.side,
    align: positioner.align,
    transitionStatus: store.transitionStatus,
    empty: store.isEmpty,
  });

  const renderProps = $derived([
    store.floatingInteractionProps,
    {
      onmousedown,
      onfocusout,
    },
    getDisabledMountTransitionStyles(store.transitionStatus),
    restProps,
  ]);
</script>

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
