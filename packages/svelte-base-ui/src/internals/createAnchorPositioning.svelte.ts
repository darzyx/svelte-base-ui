import { untrack } from 'svelte';
import {
  autoUpdate,
  flip,
  limitShift,
  offset,
  shift as floatingShift,
  size,
  type AutoUpdateOptions,
  type Middleware,
  type MiddlewareState,
  type Padding,
  type Placement,
  type Rect,
  type RootBoundary,
  type Side as PhysicalSide,
  type VirtualElement,
} from '@floating-ui/dom';
import {
  clamp,
  evaluate,
  getAlignment,
  getAlignmentAxis,
  getAxisLength,
  getPaddingObject,
  getSide,
  getSideAxis,
} from '@floating-ui/utils';
import { ownerWindow } from '../utils/owner.js';
import type { StyleProperties } from '../types/index.js';
import { useDirection } from '../direction-provider/index.js';
import { hide } from '../utils/hideMiddleware.js';
import * as CommonPositionerCssVars from '../utils/CommonPositionerCssVars.js';
import { createFloating } from '../floating/createFloating.svelte.js';
import type { FloatingContext, FloatingRootContext } from '../floating/types.js';
import type { FloatingTreeStore } from '../floating/FloatingTreeContext.svelte.js';

export type Side = 'top' | 'bottom' | 'left' | 'right' | 'inline-end' | 'inline-start';
export type Align = 'start' | 'center' | 'end';
export type Boundary = 'clipping-ancestors' | Element | Element[] | Rect;

export type OffsetFunction = (data: {
  side: Side;
  align: Align;
  anchor: { width: number; height: number };
  positioner: { width: number; height: number };
}) => number;

export interface SideFlipMode {
  side?: 'flip' | 'none' | undefined;
  align?: 'flip' | 'shift' | 'none' | undefined;
  fallbackAxisSide?: 'start' | 'end' | 'none' | undefined;
}

export interface SideShiftMode {
  side?: 'shift' | 'none' | undefined;
  align?: 'shift' | 'none' | undefined;
  fallbackAxisSide?: 'start' | 'end' | 'none' | undefined;
}

export type CollisionAvoidance = SideFlipMode | SideShiftMode;

export type AnchorProp =
  Element | null | VirtualElement | (() => Element | VirtualElement | null) | undefined;

export interface CreateAnchorPositioningOptions {
  floatingRootContext: FloatingRootContext;
  mounted: () => boolean;
  anchor?: () => AnchorProp;
  positionMethod?: () => 'absolute' | 'fixed';
  side?: () => Side;
  sideOffset?: () => number | OffsetFunction;
  align?: () => Align;
  alignOffset?: () => number | OffsetFunction;
  collisionBoundary?: () => Boundary | undefined;
  collisionPadding?: () => Padding;
  sticky?: () => boolean;
  arrowPadding?: () => number;
  disableAnchorTracking?: () => boolean;
  inline?: () => Middleware | undefined;
  keepMounted?: () => boolean;
  collisionAvoidance?: () => CollisionAvoidance;
  shift?: () => { crossAxis?: boolean; rootBoundary?: RootBoundary } | undefined;
  nodeId?: () => string | undefined;
  adaptiveOrigin?: () => Middleware | undefined;
  lazyFlip?: () => boolean | 'placement';
  externalTree?: FloatingTreeStore | undefined;
}

export interface CreateAnchorPositioningReturn {
  readonly positionerStyles: StyleProperties;
  readonly arrowStyles: StyleProperties;
  readonly arrowUncentered: boolean;
  readonly side: Side;
  readonly align: Align;
  readonly physicalSide: PhysicalSide;
  readonly anchorHidden: boolean;
  readonly isPositioned: boolean;
  readonly context: FloatingContext;
  setArrowElement: (el: Element | null) => void;
  update: () => void;
}

function getLogicalSide(sideParam: Side, renderedSide: PhysicalSide, isRtl: boolean): Side {
  if (
    (sideParam === 'inline-start' || sideParam === 'inline-end') &&
    (renderedSide === 'right' || renderedSide === 'left')
  ) {
    return (renderedSide === 'right') === isRtl ? 'inline-start' : 'inline-end';
  }
  return renderedSide;
}

function getPhysicalSide(side: Side, isRtl: boolean): PhysicalSide {
  if (side === 'inline-start') {
    return isRtl ? 'right' : 'left';
  }
  if (side === 'inline-end') {
    return isRtl ? 'left' : 'right';
  }
  return side;
}

function createArrowMiddleware(getElement: () => Element | null, padding: number): Middleware {
  return {
    name: 'arrow',
    options: padding,
    async fn(state) {
      const { placement, rects, platform, elements, middlewareData } = state;
      const element = getElement();
      const axis = getAlignmentAxis(placement);
      const length = getAxisLength(axis);

      // Transform origin still needs the arrow position when no arrow is rendered.
      // A zero-sized arrow without padding cannot displace a narrow anchor.
      const dimensions = await (element && platform.getDimensions(element));
      const arrowSize = dimensions?.[length] ?? 0;
      const endDiff =
        rects.reference[length] + rects.reference[axis] - state[axis] - rects.floating[length];
      const startDiff = state[axis] - rects.reference[axis];
      const clientSize =
        elements.floating[axis === 'y' ? 'clientHeight' : 'clientWidth'] || rects.floating[length];
      const centerToReference = endDiff / 2 - startDiff / 2;

      // Limit the padding so the arrow can still be centered.
      const half = clientSize / 2 - arrowSize / 2;
      const min = Math.min(element ? padding : 0, half - 1);
      const center = half + centerToReference;
      const offsetValue = clamp(min, center, clientSize - arrowSize - min);

      // On an aligned placement, shift the popup if the arrow would miss a
      // narrow anchor. Reset once so shift() can still constrain the popup.
      const shouldAddOffset =
        !middlewareData.arrow &&
        getAlignment(placement) != null &&
        center !== offsetValue &&
        rects.reference[length] / 2 - min - arrowSize / 2 < 0;
      const alignmentOffset = shouldAddOffset ? center - offsetValue : 0;

      return {
        [axis]: state[axis] + alignmentOffset,
        data: {
          [axis]: offsetValue,
          centerOffset: center - offsetValue - alignmentOffset,
          alignmentOffset,
        },
        reset: shouldAddOffset,
      };
    },
  };
}

function getOffsetData(state: MiddlewareState, sideParam: Side, isRtl: boolean) {
  const { rects, placement } = state;
  return {
    side: getLogicalSide(sideParam, getSide(placement), isRtl),
    align: (getAlignment(placement) || 'center') as Align,
    anchor: { width: rects.reference.width, height: rects.reference.height },
    positioner: { width: rects.floating.width, height: rects.floating.height },
  } as const;
}

const DEFAULT_COLLISION_AVOIDANCE: CollisionAvoidance = {
  side: 'flip',
  align: 'flip',
  fallbackAxisSide: 'end',
};

/**
 * Provides standardized anchor positioning behavior for floating elements.
 * CSS custom properties (`--anchor-width`, `--anchor-height`, `--available-width`,
 * `--available-height`, `--transform-origin`) are applied imperatively to the
 * floating element's style declaration, preserved across reactive renders by
 * `Render`'s per-property style attachment.
 */
export function createAnchorPositioning(
  options: CreateAnchorPositioningOptions,
): CreateAnchorPositioningReturn {
  const directionState = useDirection();
  const store = options.floatingRootContext;

  let arrowElement = $state.raw<Element | null>(null);
  let mountPlacement = $state<Placement | null>(null);

  $effect.pre(() => {
    if (!options.mounted() && mountPlacement !== null) {
      mountPlacement = null;
    }
  });

  const isRtl = $derived(directionState.current === 'rtl');
  const sideParam = $derived(options.side?.() ?? 'bottom');
  const alignParam = $derived(options.align?.() ?? 'center');
  const positionMethod = $derived(options.positionMethod?.() ?? 'absolute');
  const lazyFlip = $derived(options.lazyFlip?.() ?? false);
  const lockAlign = $derived(lazyFlip === 'placement');

  const mountSide = $derived(mountPlacement ? getSide(mountPlacement) : null);
  const mountAlign = $derived(
    mountPlacement && lockAlign ? getAlignment(mountPlacement) || 'center' : null,
  );

  const physicalPreferredSide = $derived<PhysicalSide>(
    mountSide ?? getPhysicalSide(sideParam, isRtl),
  );

  const placementAlign = $derived(mountAlign ?? alignParam);
  const placement = $derived<Placement>(
    placementAlign === 'center'
      ? physicalPreferredSide
      : (`${physicalPreferredSide}-${placementAlign}` as Placement),
  );

  const resolvedCollisionPadding = $derived.by(() => {
    const raw = options.collisionPadding?.() ?? 5;
    if (typeof raw === 'number') {
      return { top: raw, right: raw, bottom: raw, left: raw };
    }
    return {
      top: raw.top || 0,
      right: raw.right || 0,
      bottom: raw.bottom || 0,
      left: raw.left || 0,
    };
  });

  const middleware = $derived.by<Array<Middleware | null | undefined | false>>(() => {
    const collisionAvoidance = options.collisionAvoidance?.() ?? DEFAULT_COLLISION_AVOIDANCE;
    const collisionAvoidanceSide = collisionAvoidance.side || 'flip';
    const collisionAvoidanceAlign = collisionAvoidance.align || 'flip';
    const collisionAvoidanceFallbackAxisSide = collisionAvoidance.fallbackAxisSide || 'end';
    const shiftOpt = options.shift?.();
    const shiftCrossAxis = shiftOpt?.crossAxis ?? false;
    const shiftRootBoundary = shiftOpt?.rootBoundary;
    const sticky = options.sticky?.() ?? false;
    const arrowPadding = options.arrowPadding?.() ?? 5;
    const collisionBoundary = options.collisionBoundary?.() ?? 'clipping-ancestors';
    const sideOffset = options.sideOffset?.() ?? 0;
    const alignOffset = options.alignOffset?.() ?? 0;
    const inlineMiddleware = options.inline?.();
    const adaptiveOriginMiddleware = options.adaptiveOrigin?.();

    const collisionPadding = getPaddingObject(0);
    const flipPadding = getPaddingObject(0);

    // Keep the requested padding for shift and size. Give flip one extra pixel on every
    // edge to let capped popups flip, and another on the opposite edge to favor the
    // requested side when the iOS keyboard centers the input in the viewport.
    function setPadding(edge: PhysicalSide, opposite: PhysicalSide): void {
      const padding = resolvedCollisionPadding[edge];
      collisionPadding[edge] = padding;
      flipPadding[edge] = padding + 1 + (sideParam === opposite ? 1 : 0);
    }

    setPadding('top', 'bottom');
    setPadding('right', 'left');
    setPadding('bottom', 'top');
    setPadding('left', 'right');

    const commonCollisionProps = {
      boundary:
        collisionBoundary === 'clipping-ancestors'
          ? ('clippingAncestors' as const)
          : collisionBoundary,
      padding: collisionPadding,
    };

    const list: Array<Middleware | null | undefined | false> = [];

    if (inlineMiddleware) {
      list.push(inlineMiddleware);
    }

    list.push(
      offset((state) => {
        let mainAxis: number | OffsetFunction = sideOffset;
        let crossAxis: number | OffsetFunction = alignOffset;
        if (typeof mainAxis === 'function' || typeof crossAxis === 'function') {
          const data = getOffsetData(state, sideParam, isRtl);
          mainAxis = evaluate(mainAxis, data);
          crossAxis = evaluate(crossAxis, data);
        }
        return {
          mainAxis,
          crossAxis,
          alignmentAxis: crossAxis,
        };
      }),
    );

    const shiftDisabled = collisionAvoidanceAlign === 'none' && collisionAvoidanceSide !== 'shift';
    const crossAxisShiftEnabled =
      !shiftDisabled && (sticky || shiftCrossAxis || collisionAvoidanceSide === 'shift');

    const flipOptions = {
      ...commonCollisionProps,
      padding: flipPadding,
      mainAxis: !shiftCrossAxis && collisionAvoidanceSide === 'flip',
      crossAxis: collisionAvoidanceAlign === 'flip' ? ('alignment' as const) : false,
      fallbackAxisSideDirection: collisionAvoidanceFallbackAxisSide,
    };
    const flipMiddleware =
      collisionAvoidanceSide === 'none'
        ? null
        : flip(({ middlewareData }) =>
            // Once size() has run in this pass (it may have raised the cap), accept its new cap.
            middlewareData.size ? { ...flipOptions, padding: collisionPadding } : flipOptions,
          );

    const shiftMiddleware = shiftDisabled
      ? null
      : floatingShift({
          ...commonCollisionProps,
          rootBoundary: shiftRootBoundary,
          mainAxis: collisionAvoidanceAlign !== 'none',
          crossAxis: crossAxisShiftEnabled,
          limiter:
            sticky || shiftCrossAxis
              ? undefined
              : limitShift((limitData) => {
                  const arrowEl = arrowElement;
                  if (!arrowEl) {
                    return {};
                  }
                  const { width, height } = arrowEl.getBoundingClientRect();
                  const sideAxis = getSideAxis(limitData.placement);
                  const arrowSize = sideAxis === 'y' ? width : height;
                  const offsetAmount =
                    sideAxis === 'y'
                      ? collisionPadding.left + collisionPadding.right
                      : collisionPadding.top + collisionPadding.bottom;
                  return {
                    offset: arrowSize / 2 + offsetAmount / 2,
                  };
                }),
        });

    if (
      collisionAvoidanceSide === 'shift' ||
      collisionAvoidanceAlign === 'shift' ||
      placementAlign === 'center'
    ) {
      list.push(shiftMiddleware, flipMiddleware);
    } else {
      list.push(flipMiddleware, shiftMiddleware);
    }

    list.push(
      size({
        ...commonCollisionProps,
        apply({ elements: { floating }, availableWidth, availableHeight, rects }) {
          if (!untrack(() => options.mounted())) {
            return;
          }

          const dpr = ownerWindow(floating).devicePixelRatio || 1;
          const { x, y, width, height } = rects.reference;
          const anchorWidth = (Math.round((x + width) * dpr) - Math.round(x * dpr)) / dpr;
          const anchorHeight = (Math.round((y + height) * dpr) - Math.round(y * dpr)) / dpr;

          const floatingStyle = floating.style;
          floatingStyle.setProperty(CommonPositionerCssVars.availableWidth, `${availableWidth}px`);
          floatingStyle.setProperty(
            CommonPositionerCssVars.availableHeight,
            `${availableHeight}px`,
          );
          floatingStyle.setProperty(CommonPositionerCssVars.anchorWidth, `${anchorWidth}px`);
          floatingStyle.setProperty(CommonPositionerCssVars.anchorHeight, `${anchorHeight}px`);
        },
      }),
      createArrowMiddleware(() => arrowElement, arrowPadding),
      {
        name: 'transformOrigin',
        fn(state) {
          const {
            elements: { floating },
            middlewareData,
            placement: renderedPlacement,
            platform,
            rects,
            y,
          } = state;

          const renderedSide = getSide(renderedPlacement);
          const renderedAlign = getAlignment(renderedPlacement);
          const crossAxis = getAlignmentAxis(renderedPlacement);
          const isVertical = crossAxis === 'x';
          const arrowEl = arrowElement;

          const sideOffsetValue =
            typeof sideOffset === 'function'
              ? sideOffset(getOffsetData(state, sideParam, isRtl))
              : sideOffset;

          let crossOrigin: string;
          if (!arrowEl && renderedAlign && Math.abs(middlewareData.shift?.[crossAxis] || 0) <= 1) {
            crossOrigin =
              (renderedAlign === 'start') === (isVertical && platform.isRTL?.(floating) === true)
                ? '100%'
                : '0%';
          } else {
            const arrowOffset = middlewareData.arrow?.[crossAxis] || 0;
            const arrowSize = arrowEl?.[isVertical ? 'clientWidth' : 'clientHeight'] || 0;
            crossOrigin = `${arrowOffset + arrowSize / 2}px`;
          }

          let sideOrigin =
            renderedSide === 'top' || renderedSide === 'left'
              ? `calc(100% + ${sideOffsetValue}px)`
              : `${-sideOffsetValue}px`;
          if (
            crossAxisShiftEnabled &&
            isVertical &&
            Math.abs(middlewareData.shift?.y || 0) > sideOffsetValue
          ) {
            sideOrigin = `${rects.reference.y + rects.reference.height / 2 - y}px`;
          }

          const originValue = isVertical
            ? `${crossOrigin} ${sideOrigin}`
            : `${sideOrigin} ${crossOrigin}`;

          floating.style.setProperty(CommonPositionerCssVars.transformOrigin, originValue);

          return {};
        },
      },
      hide,
      adaptiveOriginMiddleware,
    );

    return list;
  });

  // Ensure positioning doesn't run initially for `keepMounted` elements that aren't open
  $effect.pre(() => {
    if (!options.mounted()) {
      store.resetElements();
    }
  });

  const autoUpdateOptions = $derived.by<AutoUpdateOptions>(() => {
    const disableTracking = options.disableAnchorTracking?.() ?? false;
    return {
      ancestorScroll: !disableTracking,
      elementResize: !disableTracking && typeof ResizeObserver !== 'undefined',
      layoutShift: !disableTracking && typeof IntersectionObserver !== 'undefined',
    };
  });

  const floating = createFloating({
    rootContext: store,
    open: () => ((options.keepMounted?.() ?? false) ? options.mounted() : undefined),
    placement: () => placement,
    middleware: () => middleware,
    strategy: () => positionMethod,
    autoUpdateOptions: () => autoUpdateOptions,
    whileElementsMounted: () => !(options.keepMounted?.() ?? false),
    nodeId: options.nodeId,
    externalTree: options.externalTree,
  });

  // Support custom `anchor` override
  let registeredPositionReference: Element | VirtualElement | null = null;
  $effect.pre(() => {
    if (!options.mounted()) {
      return;
    }
    const anchorValue = options.anchor?.();
    if (anchorValue === undefined) {
      if (registeredPositionReference !== null) {
        store.setPositionReference(null);
        registeredPositionReference = null;
      }
      return;
    }
    const resolved = (typeof anchorValue === 'function' ? anchorValue() : anchorValue) ?? null;
    if (resolved !== registeredPositionReference) {
      store.setPositionReference(resolved);
      registeredPositionReference = resolved;
    }
  });

  // keepMounted autoUpdate
  $effect(() => {
    const keepMounted = options.keepMounted?.() ?? false;
    const mounted = options.mounted();
    const reference = store.referenceElement;
    const floatingEl = store.floatingElement;
    if (keepMounted && mounted && reference && floatingEl) {
      return autoUpdate(reference, floatingEl, floating.update, autoUpdateOptions);
    }
    return undefined;
  });

  const renderedSide = $derived(getSide(floating.placement));
  const logicalRenderedSide = $derived(getLogicalSide(sideParam, renderedSide, isRtl));
  const renderedAlign = $derived<Align>((getAlignment(floating.placement) || 'center') as Align);
  const anchorHidden = $derived(Boolean(floating.middlewareData.hide?.referenceHidden));

  // Lazy flip locking
  $effect.pre(() => {
    if (
      lazyFlip &&
      options.mounted() &&
      floating.isPositioned &&
      (renderedSide !== physicalPreferredSide || (lockAlign && renderedAlign !== placementAlign))
    ) {
      mountPlacement = floating.placement;
    }
  });

  const positionerStyles = $derived.by<StyleProperties>(() => {
    const adaptive = options.adaptiveOrigin?.();
    const adaptiveStyles = (floating.middlewareData as Record<string, any>).adaptiveOrigin as
      | StyleProperties
      | undefined;
    const resolvedPosition: 'absolute' | 'fixed' = floating.isPositioned ? positionMethod : 'fixed';

    let base: StyleProperties;
    if (!floating.isPositioned) {
      base = { position: resolvedPosition, top: 0, left: 0 };
    } else if (adaptive) {
      base = {
        position: resolvedPosition,
        ...(adaptiveStyles ?? { left: `${floating.x}px`, top: `${floating.y}px` }),
      };
    } else {
      base = { ...floating.floatingStyles, position: resolvedPosition };
    }

    return base;
  });

  const arrowStyles = $derived<StyleProperties>({
    position: 'absolute',
    top:
      floating.middlewareData.arrow?.y != null ? `${floating.middlewareData.arrow.y}px` : undefined,
    left:
      floating.middlewareData.arrow?.x != null ? `${floating.middlewareData.arrow.x}px` : undefined,
  });

  const arrowUncentered = $derived(floating.middlewareData.arrow?.centerOffset !== 0);

  return {
    get positionerStyles() {
      return positionerStyles;
    },
    get arrowStyles() {
      return arrowStyles;
    },
    get arrowUncentered() {
      return arrowUncentered;
    },
    get side() {
      return logicalRenderedSide;
    },
    get align() {
      return renderedAlign;
    },
    get physicalSide() {
      return renderedSide;
    },
    get anchorHidden() {
      return anchorHidden;
    },
    get isPositioned() {
      return floating.isPositioned;
    },
    context: floating.context,
    setArrowElement(el: Element | null) {
      untrack(() => {
        const changed = arrowElement !== el;
        arrowElement = el;
        // An arrow that mounts or unmounts after the popup is positioned doesn't resize the
        // positioner, so reposition explicitly. Deferred so an anchor that changed in the same
        // commit is registered first.
        if (changed && floating.isPositioned) {
          queueMicrotask(() => {
            floating.update();
          });
        }
      });
    },
    update: floating.update,
  };
}
