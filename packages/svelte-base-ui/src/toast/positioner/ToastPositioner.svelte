<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { isElement } from '@floating-ui/utils/dom';
  import { Render } from '../../use-render/index.js';
  import { FloatingRootStore } from '../../floating/FloatingRootStore.svelte.js';
  import { createAnchorPositioning } from '../../internals/createAnchorPositioning.svelte.js';
  import { getDisabledMountTransitionStyles } from '../../internals/getDisabledMountTransitionStyles.js';
  import { popupStateMapping } from '../../utils/popupStateMapping.js';
  import {
    setToastPositionerContext,
    useToastProviderContext,
  } from '../ToastContext.svelte.js';
  import type { ToastPositionerProps, ToastPositionerState } from '../types.js';

  let {
    toast,
    anchor: anchorProp,
    positionMethod: positionMethodProp,
    side: sideProp,
    align: alignProp,
    sideOffset: sideOffsetProp,
    alignOffset: alignOffsetProp,
    collisionBoundary: collisionBoundaryProp,
    collisionPadding: collisionPaddingProp,
    collisionAvoidance: collisionAvoidanceProp,
    sticky: stickyProp,
    arrowPadding: arrowPaddingProp,
    disableAnchorTracking: disableAnchorTrackingProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ToastPositionerProps = $props();

  const store = useToastProviderContext();
  const opts = $derived(toast.positionerProps ?? {});

  const resolvedAnchor = $derived.by(() => {
    const candidate = anchorProp ?? opts.anchor;
    if (candidate == null) {
      return null;
    }
    if (isElement(candidate)) {
      return candidate;
    }
    return candidate;
  });

  const floatingStore = new FloatingRootStore({
    open: () => true,
  });

  const positioning = createAnchorPositioning({
    floatingRootContext: floatingStore,
    mounted: () => true,
    keepMounted: () => true,
    anchor: () => resolvedAnchor,
    positionMethod: () => positionMethodProp ?? opts.positionMethod ?? 'absolute',
    side: () => sideProp ?? opts.side ?? 'top',
    align: () => alignProp ?? opts.align ?? 'center',
    sideOffset: () => sideOffsetProp ?? opts.sideOffset ?? 0,
    alignOffset: () => alignOffsetProp ?? opts.alignOffset ?? 0,
    collisionBoundary: () =>
      collisionBoundaryProp ?? opts.collisionBoundary ?? 'clipping-ancestors',
    collisionPadding: () => collisionPaddingProp ?? opts.collisionPadding ?? 5,
    collisionAvoidance: () =>
      collisionAvoidanceProp ??
      opts.collisionAvoidance ?? { side: 'flip', align: 'flip', fallbackAxisSide: 'end' },
    sticky: () => stickyProp ?? opts.sticky ?? false,
    arrowPadding: () => arrowPaddingProp ?? opts.arrowPadding ?? 5,
    disableAnchorTracking: () => disableAnchorTrackingProp ?? opts.disableAnchorTracking ?? false,
  });

  setToastPositionerContext({
    get side() {
      return positioning.side;
    },
    get align() {
      return positioning.align;
    },
    get arrowStyles() {
      return positioning.arrowStyles;
    },
    get arrowUncentered() {
      return positioning.arrowUncentered;
    },
    setArrowElement: positioning.setArrowElement,
  });

  const posAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      floatingStore.setFloatingElement(node);
    });
    return () => {
      untrack(() => {
        if (floatingStore.floatingElement === node) {
          floatingStore.setFloatingElement(null);
        }
      });
    };
  };

  const domIndex = $derived(store.toastIndex(toast.id));
  const visibleIndex = $derived(store.toastVisibleIndex(toast.id));

  const componentState = $derived<ToastPositionerState>({
    side: positioning.side,
    align: positioning.align,
    anchorHidden: positioning.anchorHidden,
  });

  const renderProps = $derived([
    {
      role: 'presentation',
      style: {
        ...positioning.positionerStyles,
        '--toast-index': String(toast.transitionStatus === 'ending' ? domIndex : visibleIndex),
      },
    },
    getDisabledMountTransitionStyles(toast.transitionStatus),
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={popupStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={posAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
