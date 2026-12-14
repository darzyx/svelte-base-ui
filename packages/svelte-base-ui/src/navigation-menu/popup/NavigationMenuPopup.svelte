<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import {
    FOCUSABLE_POPUP_PROPS,
    getDisabledMountTransitionStyles,
  } from '../../utils/popups/popupHelpers.js';
  import {
    useNavigationMenuPositionerContext,
    useNavigationMenuRootContext,
  } from '../NavigationMenuContext.svelte.js';
  import type { NavigationMenuPopupProps, NavigationMenuPopupState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: NavigationMenuPopupProps = $props();

  const root = useNavigationMenuRootContext();
  const positioner = useNavigationMenuPositionerContext();

  let popupElement = $state.raw<HTMLElement | null>(null);

  createOpenChangeComplete({
    enabled: () => root.open,
    open: () => root.open,
    getElement: () => popupElement,
    onComplete() {
      if (root.open) {
        root.onOpenChangeComplete?.(true);
      }
    },
  });

  function onpointerenter(event: PointerEvent): void {
    if (event.pointerType === 'touch') return;
    root.cancelTimers();
  }

  function onpointerleave(event: PointerEvent): void {
    if (event.pointerType === 'touch') return;
    root.scheduleClose(event);
  }

  const popupAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      popupElement = node;
      root.setPopupElement(node);
    });
    return () => {
      untrack(() => {
        if (popupElement === node) {
          popupElement = null;
          root.setPopupElement(null);
        }
      });
    };
  };

  const componentState = $derived<NavigationMenuPopupState>({
    open: root.open,
    side: positioner.side,
    align: positioner.align,
    transitionStatus: root.transitionStatus,
  });

  const renderProps = $derived([
    root.floatingInteractionProps,
    {
      id: root.popupId,
      ...FOCUSABLE_POPUP_PROPS,
      onpointerenter,
      onpointerleave,
    },
    getDisabledMountTransitionStyles(root.transitionStatus),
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
