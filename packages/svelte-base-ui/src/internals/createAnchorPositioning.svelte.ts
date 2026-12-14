import { untrack } from 'svelte';
import {
  arrow as floatingArrow,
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
import { getAlignment, getSide, getSideAxis } from '@floating-ui/utils';
import { ownerDocument, ownerWindow } from '../utils/owner.js';
import type { StyleProperties } from '../types/index.js';
import { useDirection } from '../direction-provider/index.js';
import { hide } from '../utils/hideMiddleware.js';
import { DEFAULT_SIDES } from '../utils/adaptiveOriginMiddleware.js';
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
  | Element
  | null
  | VirtualElement
  | (() => Element | VirtualElement | null)
  | undefined;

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
  const isLogicalSideParam = sideParam === 'inline-start' || sideParam === 'inline-end';
  const logicalRight = isRtl ? 'inline-start' : 'inline-end';
  const logicalLeft = isRtl ? 'inline-end' : 'inline-start';
  return (
    {
      top: 'top',
      right: isLogicalSideParam ? logicalRight : 'right',
      bottom: 'bottom',
      left: isLogicalSideParam ? logicalLeft : 'left',
    } satisfies Record<PhysicalSide, Side>
  )[renderedSide];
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
 * Reactive CSS variables (`--anchor-width`, `--anchor-height`, `--available-width`,
 * `--available-height`, `--positioner-width`, `--positioner-height`, `--transform-origin`)
 * are included directly in `positionerStyles` so Svelte reactive style updates never clobber them.
 */
export function createAnchorPositioning(
  options: CreateAnchorPositioningOptions,
): CreateAnchorPositioningReturn {
  const directionState = useDirection();
  const store = options.floatingRootContext;

  let arrowElement = $state.raw<Element | null>(null);
  let mountPlacement = $state<Placement | null>(null);

  // Reactive CSS custom properties computed during middleware execution
  let measuredAvailableWidth = $state<string>('100vw');
  let measuredAvailableHeight = $state<string>('100vh');
  let measuredAnchorWidth = $state<string | undefined>(undefined);
  let measuredAnchorHeight = $state<string | undefined>(undefined);
  let measuredPositionerWidth = $state<string | undefined>(undefined);
  let measuredPositionerHeight = $state<string | undefined>(undefined);
  let measuredTransformOrigin = $state<string | undefined>(undefined);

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
    mountPlacement && lockAlign ? (getAlignment(mountPlacement) || 'center') : null,
  );

  const physicalPreferredSide = $derived<PhysicalSide>(
    mountSide ??
      (
        {
          top: 'top',
          right: 'right',
          bottom: 'bottom',
          left: 'left',
          'inline-end': isRtl ? 'left' : 'right',
          'inline-start': isRtl ? 'right' : 'left',
        } satisfies Record<Side, PhysicalSide>
      )[sideParam],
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
    const currentArrow = arrowElement;

    const cp = resolvedCollisionPadding;
    const bias = 1;
    const biasTop = sideParam === 'bottom' ? bias : 0;
    const biasBottom = sideParam === 'top' ? bias : 0;
    const biasLeft = sideParam === 'right' ? bias : 0;
    const biasRight = sideParam === 'left' ? bias : 0;

    const commonCollisionProps = {
      boundary:
        collisionBoundary === 'clipping-ancestors' ? ('clippingAncestors' as const) : collisionBoundary,
      padding: cp,
    };

    const list: Array<Middleware | null | undefined | false> = [];

    if (inlineMiddleware) {
      list.push(inlineMiddleware);
    }

    list.push(
      offset((state) => {
        const data = getOffsetData(state, sideParam, isRtl);
        const sideAxis = typeof sideOffset === 'function' ? sideOffset(data) : sideOffset;
        const alignAxis = typeof alignOffset === 'function' ? alignOffset(data) : alignOffset;
        return {
          mainAxis: sideAxis,
          crossAxis: alignAxis,
          alignmentAxis: alignAxis,
        };
      }),
    );

    const shiftDisabled = collisionAvoidanceAlign === 'none' && collisionAvoidanceSide !== 'shift';
    const crossAxisShiftEnabled =
      !shiftDisabled && (sticky || shiftCrossAxis || collisionAvoidanceSide === 'shift');

    const flipMiddleware =
      collisionAvoidanceSide === 'none'
        ? null
        : flip({
            ...commonCollisionProps,
            padding: {
              top: cp.top + bias + biasTop,
              right: cp.right + bias + biasRight,
              bottom: cp.bottom + bias + biasBottom,
              left: cp.left + bias + biasLeft,
            },
            mainAxis: !shiftCrossAxis && collisionAvoidanceSide === 'flip',
            crossAxis: collisionAvoidanceAlign === 'flip' ? 'alignment' : false,
            fallbackAxisSideDirection: collisionAvoidanceFallbackAxisSide,
          });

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
                  if (!currentArrow) {
                    return {};
                  }
                  const { width, height } = currentArrow.getBoundingClientRect();
                  const sideAxis = getSideAxis(getSide(limitData.placement));
                  const arrowSize = sideAxis === 'y' ? width : height;
                  const offsetAmount =
                    sideAxis === 'y' ? cp.left + cp.right : cp.top + cp.bottom;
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

          const availW = `${availableWidth}px`;
          const availH = `${availableHeight}px`;
          const ancW = `${anchorWidth}px`;
          const ancH = `${anchorHeight}px`;
          const posW = `${rects.floating.width}px`;
          const posH = `${rects.floating.height}px`;

          // Apply immediately so subsequent middleware in this pass see updated CSS vars
          const floatingStyle = floating.style;
          floatingStyle.setProperty(CommonPositionerCssVars.availableWidth, availW);
          floatingStyle.setProperty(CommonPositionerCssVars.availableHeight, availH);
          floatingStyle.setProperty(CommonPositionerCssVars.anchorWidth, ancW);
          floatingStyle.setProperty(CommonPositionerCssVars.anchorHeight, ancH);
          floatingStyle.setProperty(CommonPositionerCssVars.positionerWidth, posW);
          floatingStyle.setProperty(CommonPositionerCssVars.positionerHeight, posH);

          // Mirror into reactive state so Svelte's reactive style serialization preserves them
          measuredAvailableWidth = availW;
          measuredAvailableHeight = availH;
          measuredAnchorWidth = ancW;
          measuredAnchorHeight = ancH;
          measuredPositionerWidth = posW;
          measuredPositionerHeight = posH;
        },
      }),
      {
        name: 'arrow',
        async fn(state) {
          const el = currentArrow || ownerDocument(state.elements.floating).createElement('div');
          const res = await floatingArrow({
            element: el,
            padding: currentArrow ? arrowPadding : 0,
          }).fn(state);
          return res;
        },
      },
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
          const isVertical = getSideAxis(renderedSide) === 'y';

          const sideOffsetValue =
            typeof sideOffset === 'function'
              ? sideOffset(getOffsetData(state, sideParam, isRtl))
              : sideOffset;

          let crossOrigin: string;
          if (
            !currentArrow &&
            renderedAlign &&
            Math.abs(isVertical ? middlewareData.shift?.x || 0 : middlewareData.shift?.y || 0) <= 1
          ) {
            crossOrigin =
              (renderedAlign === 'start') === (isVertical && platform.isRTL?.(floating) === true)
                ? '100%'
                : '0%';
          } else {
            const arrowOffset = isVertical
              ? middlewareData.arrow?.x || 0
              : middlewareData.arrow?.y || 0;
            const arrowSize = isVertical
              ? currentArrow?.clientWidth || 0
              : currentArrow?.clientHeight || 0;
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
          measuredTransformOrigin = originValue;

          return {};
        },
      },
      hide,
      adaptiveOriginMiddleware,
    );

    return list;
  });

  // Reset elements when unmounted
  $effect.pre(() => {
    if (!options.mounted()) {
      measuredAvailableWidth = '100vw';
      measuredAvailableHeight = '100vh';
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
    open: () => ((options.keepMounted?.() ?? false) ? options.mounted() : store.open),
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
    const adaptiveData = (floating.middlewareData as Record<string, any>).adaptiveOrigin || DEFAULT_SIDES;
    const resolvedPosition: 'absolute' | 'fixed' = floating.isPositioned ? positionMethod : 'fixed';

    let base: StyleProperties;
    if (!floating.isPositioned) {
      base = { position: resolvedPosition, top: 0, left: 0 };
    } else if (adaptive) {
      base = {
        position: resolvedPosition,
        [adaptiveData.sideX]: `${floating.x}px`,
        [adaptiveData.sideY]: `${floating.y}px`,
      };
    } else {
      base = { ...floating.floatingStyles, position: resolvedPosition };
    }

    base[CommonPositionerCssVars.availableWidth] = measuredAvailableWidth;
    base[CommonPositionerCssVars.availableHeight] = measuredAvailableHeight;
    if (measuredAnchorWidth !== undefined) {
      base[CommonPositionerCssVars.anchorWidth] = measuredAnchorWidth;
    }
    if (measuredAnchorHeight !== undefined) {
      base[CommonPositionerCssVars.anchorHeight] = measuredAnchorHeight;
    }
    if (measuredPositionerWidth !== undefined) {
      base[CommonPositionerCssVars.positionerWidth] = measuredPositionerWidth;
    }
    if (measuredPositionerHeight !== undefined) {
      base[CommonPositionerCssVars.positionerHeight] = measuredPositionerHeight;
    }
    if (measuredTransformOrigin !== undefined) {
      base[CommonPositionerCssVars.transformOrigin] = measuredTransformOrigin;
    }

    if (!floating.isPositioned) {
      base.opacity = 0;
    }

    return base;
  });

  const arrowStyles = $derived<StyleProperties>({
    position: 'absolute',
    top: floating.middlewareData.arrow?.y != null ? `${floating.middlewareData.arrow.y}px` : undefined,
    left: floating.middlewareData.arrow?.x != null ? `${floating.middlewareData.arrow.x}px` : undefined,
  });

  const arrowUncentered = $derived(
    floating.middlewareData.arrow?.centerOffset !== undefined &&
      floating.middlewareData.arrow.centerOffset !== 0,
  );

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
        arrowElement = el;
      });
    },
    update: floating.update,
  };
}
