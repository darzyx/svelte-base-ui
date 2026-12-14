<script lang="ts">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
  import {
    closest,
    createDismiss,
    createHoverFloatingInteraction,
    FloatingRootStore,
    getTarget,
  } from '../../floating/index.js';
  import { createCompositeRoot } from '../../internals/composite/index.js';
  import {
    setNavigationMenuDismissContext,
    useNavigationMenuRootContext,
    useNavigationMenuTreeContext,
  } from '../NavigationMenuContext.svelte.js';
  import { NAVIGATION_MENU_TRIGGER_IDENTIFIER } from '../utils/constants.js';
  import type { NavigationMenuListProps, NavigationMenuListState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: NavigationMenuListProps = $props();

  const root = useNavigationMenuRootContext();
  const nodeId = useNavigationMenuTreeContext();

  const fallbackContext = new FloatingRootStore({ syncOnly: true });
  const getContext = () => root.floatingRootContext ?? fallbackContext;

  const interactionsEnabled = $derived(root.positionerElement != null || root.value == null);
  const hoverInteractionsEnabled = $derived(
    root.positionerElement != null || root.viewportElement != null || root.value == null,
  );

  createHoverFloatingInteraction(getContext, {
    enabled: () => Boolean(root.floatingRootContext) && hoverInteractionsEnabled,
    closeDelay: () => root.closeDelay,
    nodeId: () => nodeId,
  });

  const dismiss = createDismiss(getContext, {
    enabled: () => interactionsEnabled,
    outsidePressEvent: () => 'intentional',
    outsidePress: () => (event) => {
      const target = getTarget(event) as Element | null;
      const closestNavigationMenuTrigger = closest(
        target,
        `[${NAVIGATION_MENU_TRIGGER_IDENTIFIER}]`,
      );
      return closestNavigationMenuTrigger === null;
    },
  });

  setNavigationMenuDismissContext({
    get dismissProps() {
      return root.floatingRootContext ? dismiss() : undefined;
    },
  });

  const isNested = untrack(() => root.nested);
  const composite = isNested
    ? null
    : createCompositeRoot({
        orientation: () => root.orientation,
        loopFocus: () => false,
      });

  function onkeydown(event: KeyboardEvent): void {
    const shouldStop =
      (root.orientation === 'horizontal' &&
        (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) ||
      (root.orientation === 'vertical' &&
        (event.key === 'ArrowUp' || event.key === 'ArrowDown'));

    if (shouldStop) {
      event.stopPropagation();
    }
  }

  const componentState = $derived<NavigationMenuListState>({
    open: root.open,
  });

  const renderProps = $derived([
    ...(composite ? [composite.props] : []),
    root.floatingRootContext ? (dismiss().floating ?? {}) : {},
    ...(isNested ? [] : [{ onkeydown }]),
    restProps,
  ]);
</script>

<Render
  defaultTagName="ul"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
