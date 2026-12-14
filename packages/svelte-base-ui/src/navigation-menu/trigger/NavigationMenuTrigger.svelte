<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/createButton.svelte.js';
  import { REASONS } from '../../internals/reasons.js';
  import { useDirection } from '../../direction-provider/index.js';
  import { FocusGuard, tabbable } from '../../floating/index.js';
  import { serializeStyle } from '../../utils/style.js';
  import { visuallyHidden } from '../../utils/visuallyHidden.js';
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
  const direction = useDirection();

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
    const isRtl = direction.current === 'rtl';
    const openKey =
      root.orientation === 'horizontal'
        ? 'ArrowDown'
        : isRtl
          ? 'ArrowLeft'
          : 'ArrowRight';
    if (event.key === openKey) {
      event.preventDefault();
      if (!item.open) {
        root.setValue(item.value, REASONS.listNavigation, event, triggerElement);
      }
      queueMicrotask(() => {
        if (root.popupElement) {
          const focusables = tabbable(root.popupElement);
          (focusables[0] ?? root.popupElement).focus();
        }
      });
    }
  }

  function handleAfterGuardFocus(): void {
    if (!item.open || !root.popupElement) return;
    const focusables = tabbable(root.popupElement);
    if (focusables.length > 0) {
      focusables[0]!.focus();
    } else {
      root.popupElement.focus();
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
{#if item.open}
  <span aria-owns={root.viewportElement?.id || root.popupId} style={serializeStyle(visuallyHidden)}></span>
  <FocusGuard onfocus={handleAfterGuardFocus} />
{/if}
