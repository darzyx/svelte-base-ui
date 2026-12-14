<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import {
    arrow as arrowMiddleware,
    autoUpdate,
    computePosition,
    flip,
    hide,
    offset,
    shift,
    size,
    type Alignment,
    type Placement,
    type Side,
    type Strategy,
  } from '@floating-ui/dom';
  import type { BaseUIComponentProps, StyleProperties } from '../../types/index.js';
  import { Render } from '../../use-render/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import {
    usePopoverRootContext,
    type PopoverPositionerState,
  } from '../root/PopoverRootContext.svelte.js';

  export interface PopoverPositionerProps
    extends BaseUIComponentProps<'div', PopoverPositionerState, HTMLDivElement> {
    side?: Side | undefined;
    align?: Alignment | 'center' | undefined;
    sideOffset?: number | undefined;
    alignOffset?: number | undefined;
    collisionPadding?: number | undefined;
    positionMethod?: Strategy | undefined;
    arrowPadding?: number | undefined;
    anchor?: HTMLElement | null | undefined;
  }

  const positionerStateMapping: StateAttributesMapping<PopoverPositionerState> = {
    open(value) {
      return value ? { 'data-open': '' } : { 'data-closed': '' };
    },
    anchorHidden(value) {
      return value ? { 'data-anchor-hidden': '' } : null;
    },
  };

  let {
    side: sideProp = 'bottom',
    align: alignProp = 'center',
    sideOffset = 0,
    alignOffset = 0,
    collisionPadding = 5,
    positionMethod = 'absolute',
    arrowPadding = 5,
    anchor,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: PopoverPositionerProps = $props();

  const root = usePopoverRootContext();

  const desiredPlacement = $derived<Placement>(
    alignProp === 'center' ? sideProp : `${sideProp}-${alignProp}`,
  );

  // Floating geometry stored in reactive state and merged via internalProps.style
  // so reactive user `style` props NEVER clobber positioning or CSS custom properties.
  let floatingX = $state<number>(0);
  let floatingY = $state<number>(0);
  let isPositioned = $state<boolean>(false);
  let anchorWidth = $state<number | null>(null);
  let anchorHeight = $state<number | null>(null);
  let availableWidth = $state<number | null>(null);
  let availableHeight = $state<number | null>(null);
  let transformOrigin = $state<string>('top center');

  const positionerAttachment: Attachment<HTMLDivElement> = (node) => {
    root.setPositionerElement(node);

    $effect(() => {
      const referenceEl = anchor ?? root.triggerElement;
      const placement = desiredPlacement;
      const strategy = positionMethod;
      const currentSideOffset = sideOffset;
      const currentAlignOffset = alignOffset;
      const currentPadding = collisionPadding;
      const currentArrowEl = root.arrowElement;
      const currentArrowPadding = arrowPadding;

      if (!referenceEl) {
        return undefined;
      }

      let disposed = false;

      const update = () => {
        let nextAnchorW: number | null = null;
        let nextAnchorH: number | null = null;
        let nextAvailW: number | null = null;
        let nextAvailH: number | null = null;

        const middleware = [
          offset({ mainAxis: currentSideOffset, crossAxis: currentAlignOffset }),
          flip({ padding: currentPadding }),
          shift({ padding: currentPadding }),
          size({
            padding: currentPadding,
            apply({ availableWidth: aw, availableHeight: ah, rects }) {
              nextAnchorW = rects.reference.width;
              nextAnchorH = rects.reference.height;
              nextAvailW = Math.max(0, aw);
              nextAvailH = Math.max(0, ah);
            },
          }),
          hide(),
        ];

        if (currentArrowEl) {
          middleware.push(arrowMiddleware({ element: currentArrowEl, padding: currentArrowPadding }));
        }

        void computePosition(referenceEl, node, {
          placement,
          strategy,
          middleware,
        }).then(({ x, y, placement: resolvedPlacement, middlewareData }) => {
          if (disposed) return;

          const [resolvedSide, resolvedAlign] = resolvedPlacement.split('-') as [
            Side,
            Alignment | undefined,
          ];
          const hidden = Boolean(middlewareData.hide?.referenceHidden);
          const arrowData = middlewareData.arrow;

          const roundedX = Math.round(x);
          const roundedY = Math.round(y);
          if (floatingX !== roundedX) floatingX = roundedX;
          if (floatingY !== roundedY) floatingY = roundedY;
          if (!isPositioned) isPositioned = true;
          if (anchorWidth !== nextAnchorW) anchorWidth = nextAnchorW;
          if (anchorHeight !== nextAnchorH) anchorHeight = nextAnchorH;
          if (availableWidth !== nextAvailW) availableWidth = nextAvailW;
          if (availableHeight !== nextAvailH) availableHeight = nextAvailH;

          const originMap: Record<Side, string> = {
            top: 'bottom center',
            bottom: 'top center',
            left: 'right center',
            right: 'left center',
          };
          const nextOrigin = originMap[resolvedSide];
          if (transformOrigin !== nextOrigin) transformOrigin = nextOrigin;

          root.setPlacementState({
            side: resolvedSide,
            align: resolvedAlign ?? 'center',
            anchorHidden: hidden,
            arrowX: arrowData?.x,
            arrowY: arrowData?.y,
            arrowUncentered: arrowData?.centerOffset !== 0,
          });
        });
      };

      const cleanupAutoUpdate = autoUpdate(referenceEl, node, update);
      return () => {
        disposed = true;
        cleanupAutoUpdate();
      };
    });

    return () => {
      if (root.positionerElement === node) {
        root.setPositionerElement(null);
      }
    };
  };

  const componentState = $derived<PopoverPositionerState>({
    open: root.open,
    side: root.side,
    align: root.align,
    anchorHidden: root.anchorHidden,
  });

  const positionerStyle = $derived.by<StyleProperties>(() => {
    const styles: StyleProperties = {
      position: positionMethod,
      top: 0,
      left: 0,
      transform: `translate3d(${floatingX}px, ${floatingY}px, 0)`,
      '--transform-origin': transformOrigin,
    };
    if (!isPositioned) {
      styles.visibility = 'hidden';
    }
    if (anchorWidth !== null) {
      styles['--anchor-width'] = `${anchorWidth}px`;
    }
    if (anchorHeight !== null) {
      styles['--anchor-height'] = `${anchorHeight}px`;
    }
    if (availableWidth !== null) {
      styles['--available-width'] = `${availableWidth}px`;
    }
    if (availableHeight !== null) {
      styles['--available-height'] = `${availableHeight}px`;
    }
    return styles;
  });

  const internalProps = $derived([
    {
      role: 'presentation',
      hidden: !root.mounted ? true : undefined,
      style: positionerStyle,
    },
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={positionerStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={positionerAttachment}
  {internalProps}
  externalProps={restProps}
>
  {@render children?.()}
</Render>
