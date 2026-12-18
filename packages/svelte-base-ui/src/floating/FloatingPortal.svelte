<script module lang="ts">
  import { createFlushBeforePaint } from '../internals/createFlushBeforePaint.js';

  // A separate queue: a shared batch could run an animation completion that removes the container
  // before this read commits.
  const flushContainerUpdates = createFlushBeforePaint();
</script>

<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { isNode } from '@floating-ui/utils/dom';
  import { Render } from '../use-render/index.js';
  import type { BaseUIComponentProps } from '../types/index.js';
  import { addEventListener } from '../utils/addEventListener.js';
  import { mergeCleanups } from '../utils/mergeCleanups.js';
  import { createChangeEventDetails } from '../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../internals/reasons.js';
  import { createAttribute } from './utils/createAttribute.js';
  import { OWNER_VISUALLY_HIDDEN } from './utils/constants.js';
  import { markAncestorsInsideTree, registerPortalOrigin } from './utils/portalTree.js';
  import {
    disableFocusInside,
    enableFocusInside,
    getNextTabbable,
    getPreviousTabbable,
    isOutsideEvent,
  } from './utils/tabbable.js';
  import FocusGuard from './FocusGuard.svelte';
  import type { PortalContainer } from './types.js';
  import {
    setFloatingPortalContext,
    useFloatingPortalContext,
    type FocusManagerState,
  } from './FloatingPortalContext.svelte.js';

  export interface FloatingPortalProps extends BaseUIComponentProps<'div', Record<string, never>> {
    container?: PortalContainer | undefined;
    portalOwnerRole?: string | undefined;
    children?: Snippet | undefined;
  }

  let {
    container: containerProp,
    portalOwnerRole,
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: FloatingPortalProps = $props();

  const generatedId = $props.id();
  const portalAttr = createAttribute('portal');
  const parentPortalContext = useFloatingPortalContext();

  let mounted = $state(false);
  let portalNode = $state.raw<HTMLElement | null>(null);
  let focusManagerState = $state.raw<FocusManagerState>(null);

  let beforeOutsideEl = $state.raw<HTMLSpanElement | null>(null);
  let afterOutsideEl = $state.raw<HTMLSpanElement | null>(null);
  const beforeOutsideRef = {
    get current() {
      return beforeOutsideEl;
    },
    set current(v: HTMLSpanElement | null) {
      beforeOutsideEl = v;
    },
  };
  const afterOutsideRef = {
    get current() {
      return afterOutsideEl;
    },
    set current(v: HTMLSpanElement | null) {
      afterOutsideEl = v;
    },
  };
  const beforeInsideRef: { current: HTMLSpanElement | null } = { current: null };
  const afterInsideRef: { current: HTMLSpanElement | null } = { current: null };

  let focusInsideDisabled = false;

  $effect.pre(() => {
    mounted = true;
  });

  let containerCheck = $state(0);

  function resolveContainer(): HTMLElement | ShadowRoot | null {
    if (containerProp === null) {
      return null;
    }
    if (typeof containerProp === 'function') {
      return containerProp() ?? null;
    }
    if (containerProp && isNode(containerProp)) {
      return containerProp;
    }
    return parentPortalContext?.portalNode ?? document.body;
  }

  let resolvedContainerReady = $state(false);
  let hasRetriedContainer = false;

  $effect.pre(() => {
    const currentContainerProp = containerProp;
    if (currentContainerProp === null) {
      hasRetriedContainer = false;
      resolvedContainerReady = false;
      return undefined;
    }
    if (typeof currentContainerProp === 'function') {
      const value = currentContainerProp();
      if (value != null) {
        hasRetriedContainer = false;
        resolvedContainerReady = true;
        return undefined;
      }
      if (hasRetriedContainer) {
        resolvedContainerReady = true;
        return undefined;
      }
      // Ancestor and later sibling refs attach after this effect. Retry before paint so the
      // portal mounts directly into the resolved container instead of flashing in `document.body`.
      resolvedContainerReady = false;
      let cancelled = false;
      flushContainerUpdates(() => {
        if (!cancelled) {
          hasRetriedContainer = true;
          containerCheck += 1;
          resolvedContainerReady = true;
        }
      });
      return () => {
        cancelled = true;
      };
    }
    hasRetriedContainer = false;
    resolvedContainerReady = true;
    return undefined;
  });

  // Stable attachment that moves the portal element into the resolved container
  // and keeps Svelte context + reactive ownership intact.
  const portalAttachment: Attachment<HTMLElement> = (node) => {
    const unregisterOrigin = registerPortalOrigin(node, node.parentNode);

    const markAncestors = () => markAncestorsInsideTree(node);
    const unsubscribePortalTree = mergeCleanups(
      addEventListener(node, 'click', markAncestors, true),
      addEventListener(node, 'mousedown', markAncestors, true),
      addEventListener(node, 'pointerdown', markAncestors, true),
      addEventListener(node, 'mouseup', markAncestors, true),
      addEventListener(node, 'touchend', markAncestors, { capture: true, passive: true }),
      addEventListener(node, 'touchmove', markAncestors, { capture: true, passive: true }),
    );

    untrack(() => {
      portalNode = node;
    });

    $effect.pre(() => {
      void containerCheck;
      const target =
        resolveContainer() ??
        (containerProp === null ? null : (parentPortalContext?.portalNode ?? document.body));
      if (!target) {
        if (node.parentNode) {
          node.parentNode.removeChild(node);
        }
        return;
      }
      if (node.parentNode !== target) {
        target.appendChild(node);
      }
    });

    return () => {
      unsubscribePortalTree();
      unregisterOrigin();
      if (node.parentNode) {
        node.parentNode.removeChild(node);
      }
      untrack(() => {
        if (portalNode === node) {
          portalNode = null;
        }
      });
    };
  };

  // Non-modal tabbable portal focus management
  $effect(() => {
    const node = portalNode;
    const modal = focusManagerState?.modal;
    if (!node || modal) {
      return undefined;
    }

    function onFocus(event: FocusEvent): void {
      if (!node || !isOutsideEvent(event)) {
        return;
      }

      if (event.type === 'focus' || event.type === 'focusin') {
        // Focus can also arrive without a related target, such as when a popup in a sibling
        // portal returns focus after its focused element was removed.
        if (focusInsideDisabled) {
          enableFocusInside(node);
          focusInsideDisabled = false;
        }
      } else if (event.relatedTarget) {
        disableFocusInside(node);
        focusInsideDisabled = true;
      }
    }

    // Listen to native `focus` in the capture phase so tabbability is restored
    // before descendant FocusGuard `onfocus` handlers run (native `focus` fires
    // before `focusin`).
    return mergeCleanups(
      addEventListener(node, 'focus', onFocus, true),
      addEventListener(node, 'focusin', onFocus, true),
      addEventListener(node, 'focusout', onFocus, true),
    );
  });

  $effect.pre(() => {
    const node = portalNode;
    const isOpen = focusManagerState?.open;
    if (!node || isOpen !== true || !focusInsideDisabled) {
      return;
    }
    enableFocusInside(node);
    focusInsideDisabled = false;
  });

  const shouldRenderGuards = $derived(
    Boolean(focusManagerState && !focusManagerState.modal && focusManagerState.open && portalNode),
  );

  const resolvedId = $derived(idProp ?? generatedId);

  setFloatingPortalContext({
    get portalNode() {
      return portalNode;
    },
    setFocusManagerState(next) {
      focusManagerState = next;
    },
    beforeInsideRef,
    afterInsideRef,
    beforeOutsideRef,
    afterOutsideRef,
  });

  const renderProps = $derived([
    {
      id: resolvedId,
      [portalAttr]: '',
    },
    restProps,
  ]);
</script>

{#if mounted && containerProp !== null && resolvedContainerReady}
  {#if shouldRenderGuards && portalNode}
    <FocusGuard
      data-type="outside"
      bind:ref={beforeOutsideEl}
      onfocus={(event) => {
        if (portalNode && isOutsideEvent(event, portalNode)) {
          beforeInsideRef.current?.focus();
        } else {
          const domReference = focusManagerState ? focusManagerState.domReference : null;
          const prevTabbable = getPreviousTabbable(domReference);
          prevTabbable?.focus();
        }
      }}
    />
    <span role={portalOwnerRole} aria-owns={resolvedId} style={OWNER_VISUALLY_HIDDEN}></span>
  {/if}
  <Render
    defaultTagName="div"
    {render}
    state={{}}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={portalAttachment}
    props={renderProps}
  >
    {@render children?.()}
  </Render>
  {#if shouldRenderGuards && portalNode}
    <FocusGuard
      data-type="outside"
      bind:ref={afterOutsideEl}
      onfocus={(event) => {
        if (portalNode && isOutsideEvent(event, portalNode)) {
          afterInsideRef.current?.focus();
        } else {
          const domReference = focusManagerState ? focusManagerState.domReference : null;
          const nextTabbable = getNextTabbable(domReference);
          nextTabbable?.focus();

          if (focusManagerState?.closeOnFocusOut) {
            focusManagerState.onOpenChange(
              false,
              createChangeEventDetails(REASONS.focusOut, event),
            );
          }
        }
      }}
    />
  {/if}
{/if}
