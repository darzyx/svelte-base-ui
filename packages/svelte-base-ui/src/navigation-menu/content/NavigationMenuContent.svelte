<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createUnmountAfterClose } from '../../internals/createUnmountAfterClose.svelte.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import {
    useNavigationMenuItemContext,
    useNavigationMenuRootContext,
  } from '../NavigationMenuContext.svelte.js';
  import type { NavigationMenuContentProps, NavigationMenuContentState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: NavigationMenuContentProps = $props();

  const root = useNavigationMenuRootContext();
  const item = useNavigationMenuItemContext();

  let contentElement = $state.raw<HTMLElement | null>(null);

  const lifecycle = createUnmountAfterClose({
    open: () => item.open,
    getElement: () => contentElement,
    preventUnmountOnClose: () => false,
    setPreventUnmountOnClose: () => {},
    onUnmount: () => {},
  });

  const contentStateMapping = {
    ...popupTransitionStateMapping,
    activationDirection(value: unknown) {
      return value ? { 'data-activation-direction': String(value) } : null;
    },
  };

  // Move the content node into the NavigationMenu.Viewport when present (matching upstream portal into viewport)
  const contentAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      contentElement = node;
    });

    $effect(() => {
      const target = root.viewportElement;
      if (target && node.parentNode !== target) {
        target.appendChild(node);
      }
    });

    return () => {
      node.remove();
      untrack(() => {
        if (contentElement === node) {
          contentElement = null;
        }
      });
    };
  };

  const componentState = $derived<NavigationMenuContentState>({
    open: item.open,
    transitionStatus: lifecycle.transitionStatus,
    activationDirection: root.activationDirection,
  });

  const renderProps = $derived([
    {
      id: item.contentId,
    },
    restProps,
  ]);
</script>

{#if lifecycle.mounted}
  <Render
    defaultTagName="div"
    {render}
    state={componentState}
    stateAttributesMapping={contentStateMapping}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={contentAttachment}
    props={renderProps}
  >
    {@render children?.()}
  </Render>
{/if}
