<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/createButton.svelte.js';
  import { REASONS } from '../../internals/reasons.js';
  import { pressableTriggerOpenStateMapping } from '../../utils/popupStateMapping.js';
  import {
    useNavigationMenuItemContext,
    useNavigationMenuRootContext,
  } from '../NavigationMenuContext.svelte.js';
  import type { NavigationMenuTriggerProps, NavigationMenuTriggerState } from '../types.js';

  let {
    nativeButton = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: NavigationMenuTriggerProps = $props();

  const root = useNavigationMenuRootContext();
  const item = useNavigationMenuItemContext();

  let triggerElement = $state.raw<HTMLElement | null>(null);

  const button = createButton({
    disabled: () => false,
    native: () => nativeButton,
  });

  function onclick(event: MouseEvent): void {
    if (item.open && root.stickIfOpen) {
      return;
    }
    const nextValue = item.open ? null : item.value;
    root.setValue(nextValue, REASONS.triggerPress, event, triggerElement);
  }

  function onpointerenter(event: PointerEvent): void {
    if (event.pointerType === 'touch') return;
    if (triggerElement) {
      root.scheduleOpen(item.value, triggerElement, event);
    }
  }

  function onpointerleave(event: PointerEvent): void {
    if (event.pointerType === 'touch') return;
    root.scheduleClose(event);
  }

  function onkeydown(event: KeyboardEvent): void {
    if (
      (root.orientation === 'horizontal' && event.key === 'ArrowDown') ||
      (root.orientation === 'vertical' && event.key === 'ArrowRight')
    ) {
      if (!item.open) {
        event.preventDefault();
        root.setValue(item.value, REASONS.listNavigation, event, triggerElement);
      }
    }
  }

  const triggerAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      triggerElement = node;
    });
    const unregister = root.registerTrigger(item.value, node);
    const cleanupButton = button.buttonAttachment(node);
    return () => {
      unregister();
      cleanupButton?.();
      untrack(() => {
        if (triggerElement === node) {
          triggerElement = null;
        }
      });
    };
  };

  const componentState = $derived<NavigationMenuTriggerState>({
    open: item.open,
  });

  const renderProps = $derived([
    {
      type: nativeButton ? 'button' : undefined,
      'aria-expanded': item.open ? 'true' : 'false',
      'aria-controls': item.open ? item.contentId : undefined,
      onclick,
      onpointerenter,
      onpointerleave,
      onkeydown,
    },
    restProps,
    button.getButtonProps,
  ]);
</script>

<Render
  defaultTagName="button"
  {render}
  state={componentState}
  stateAttributesMapping={pressableTriggerOpenStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={triggerAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
