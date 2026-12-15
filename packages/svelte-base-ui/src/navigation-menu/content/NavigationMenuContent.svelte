<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createTransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { createCompositeRoot } from '../../internals/composite/index.js';
  import { contains, FloatingNode, getTarget } from '../../floating/index.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import {
    useNavigationMenuItemContext,
    useNavigationMenuRootContext,
    useNavigationMenuTreeContext,
  } from '../NavigationMenuContext.svelte.js';
  import type { NavigationMenuContentProps, NavigationMenuContentState } from '../types.js';

  let {
    keepMounted = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: NavigationMenuContentProps = $props();

  const root = useNavigationMenuRootContext();
  const item = useNavigationMenuItemContext();
  const nodeId = useNavigationMenuTreeContext();

  const open = $derived(root.mounted && root.value === item.value);

  let contentElement = $state.raw<HTMLDivElement | null>(null);
  let hasMountedInPortal = $state(false);
  let focusInside = $state(false);

  const transition = createTransitionStatus(() => open);

  // If the popup unmounts before the content's exit animation completes, reset the internal
  // mounted state so the next open can re-enter via `transitionStatus="starting"`.
  $effect.pre(() => {
    if (transition.mounted && !root.mounted) {
      transition.setMounted(false);
    }
  });

  createOpenChangeComplete({
    open: () => open,
    getElement: () => contentElement,
    onComplete() {
      if (!open) {
        transition.setMounted(false);
      }
    },
  });

  // Ensure the shared ref is updated when re-entering while still mounted
  $effect.pre(() => {
    if (
      open &&
      contentElement &&
      untrack(() => root.currentContentRef.current) !== contentElement
    ) {
      root.currentContentRef.current = contentElement;
    }
  });

  const portalContainer = $derived(root.viewportTargetElement || root.viewportElement);
  const hidden = $derived(keepMounted && !transition.mounted);
  const shouldRenderInline = $derived(keepMounted && !portalContainer && !hasMountedInPortal);

  $effect.pre(() => {
    if (keepMounted && portalContainer && !hasMountedInPortal) {
      hasMountedInPortal = true;
    }
  });

  const shouldRenderPortaled = $derived(
    !shouldRenderInline && Boolean(portalContainer) && (transition.mounted || keepMounted),
  );

  const composite = createCompositeRoot();

  const contentStateMapping = {
    ...popupTransitionStateMapping,
    activationDirection(value: unknown) {
      return value ? { 'data-activation-direction': String(value) } : null;
    },
  };

  // Move the content node into the NavigationMenu.Viewport (or viewportTargetElement)
  const portaledAttachment: Attachment<HTMLElement> = (node) => {
    const el = node as HTMLDivElement;
    untrack(() => {
      contentElement = el;
      if (open) {
        root.currentContentRef.current = el;
      }
    });

    $effect.pre(() => {
      const target = portalContainer;
      if (target && node.parentNode !== target) {
        target.appendChild(node);
      }
    });

    return () => {
      node.remove();
      untrack(() => {
        if (contentElement === el) {
          contentElement = null;
        }
        if (root.currentContentRef.current === el) {
          root.currentContentRef.current = null;
        }
      });
    };
  };

  const commonProps = {
    onfocus(event: FocusEvent) {
      const target = getTarget(event) as Element | null;
      if (target?.hasAttribute('data-base-ui-focus-guard')) {
        return;
      }
      focusInside = true;
    },
    onblur(event: FocusEvent) {
      if (!contains(event.currentTarget as Element | null, event.relatedTarget as Element | null)) {
        focusInside = false;
      }
    },
  };

  const componentState = $derived<NavigationMenuContentState>({
    open,
    transitionStatus: transition.transitionStatus,
    activationDirection: root.activationDirection,
  });

  const exitingProps = $derived(
    !open && transition.mounted
      ? {
          style: { position: 'absolute', top: '0px', left: '0px' },
          inert: !focusInside ? true : undefined,
        }
      : {},
  );

  const inlineRenderProps = $derived([
    composite.props,
    commonProps,
    exitingProps,
    { hidden: true },
    restProps,
  ]);

  const portaledRenderProps = $derived([
    composite.props,
    commonProps,
    exitingProps,
    hidden ? { hidden: true } : {},
    restProps,
  ]);
</script>

{#if shouldRenderInline}
  <Render
    defaultTagName="div"
    {render}
    state={componentState}
    stateAttributesMapping={contentStateMapping}
    class={classProp}
    style={styleProp}
    bind:ref
    props={inlineRenderProps}
  >
    {@render children?.()}
  </Render>
{:else if shouldRenderPortaled}
  <FloatingNode id={nodeId ?? ''}>
    <Render
      defaultTagName="div"
      {render}
      state={componentState}
      stateAttributesMapping={contentStateMapping}
      class={classProp}
      style={styleProp}
      bind:ref
      attachment={portaledAttachment}
      props={portaledRenderProps}
    >
      {@render children?.()}
    </Render>
  </FloatingNode>
{/if}
