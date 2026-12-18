import { getComputedStyle } from '@floating-ui/utils/dom';
import { clamp } from '../../utils/clamp.js';
import { ownerDocument } from '../../utils/owner.js';
import { useDialogRootContext } from '../../dialog/root/DialogRootContext.svelte.js';
import { useDrawerRootContext } from '../DrawerContext.svelte.js';
import type { DrawerSnapPoint } from '../types.js';

export interface ResolvedDrawerSnapPoint {
  value: DrawerSnapPoint;
  height: number;
  offset: number;
}

/**
 * Resolves the vertical swipe movement for a snap point, applying square-root damping once the drag
 * overshoots the fully-open edge (`nextOffset < 0`) so the popup resists travelling past it.
 */
export function getSnapPointSwipeMovement(baseOffset: number, movementValue: number): number {
  const nextOffset = baseOffset + movementValue;
  if (nextOffset >= 0) {
    return movementValue;
  }

  return -Math.sqrt(-nextOffset) - baseOffset;
}

/**
 * Resolves a snap point to a height clamped to the popup and viewport, or `null` if it is invalid.
 */
function resolveSnapPointHeight(
  snapPoint: DrawerSnapPoint,
  viewportHeight: number,
  rootFontSize: number,
  popupHeight: number,
): number | null {
  if (!Number.isFinite(viewportHeight) || viewportHeight <= 0) {
    return null;
  }

  let value: number;
  let scale = 1;
  if (typeof snapPoint === 'number') {
    value = snapPoint;
    if (snapPoint <= 1) {
      scale = viewportHeight;
    }
  } else {
    const trimmed = snapPoint.trim();
    if (trimmed.endsWith('rem')) {
      scale = rootFontSize;
    } else if (!trimmed.endsWith('px')) {
      return null;
    }
    value = Number.parseFloat(trimmed);
  }

  if (!Number.isFinite(value)) {
    return null;
  }
  return clamp(value * scale, 0, Math.min(popupHeight, viewportHeight));
}

/**
 * Returns the index of the value closest to `target`, or `-1` if `values` is empty.
 */
export function closestSnapPointIndex(values: number[], target: number): number {
  let closestIndex = -1;
  let closestDistance = Infinity;

  for (let index = 0; index < values.length; index += 1) {
    const distance = Math.abs(values[index]! - target);
    if (distance < closestDistance) {
      closestDistance = distance;
      closestIndex = index;
    }
  }

  return closestIndex;
}

export function createDrawerSnapPoints() {
  const store = useDialogRootContext();
  const drawer = useDrawerRootContext();

  let viewportHeight = $state(0);
  let rootFontSize = $state(16);

  function measureViewportHeight(viewportEl: HTMLElement | null): void {
    const doc = ownerDocument(viewportEl);
    const html = doc.documentElement;

    viewportHeight = viewportEl ? viewportEl.offsetHeight : html.clientHeight;

    const fontSize = parseFloat(getComputedStyle(html).fontSize);
    if (Number.isFinite(fontSize)) {
      rootFontSize = fontSize;
    }
  }

  $effect.pre(() => {
    const viewportEl = store.viewportElement;
    measureViewportHeight(viewportEl);

    if (!viewportEl || typeof ResizeObserver !== 'function') {
      return undefined;
    }

    const resizeObserver = new ResizeObserver(() => measureViewportHeight(viewportEl));
    resizeObserver.observe(viewportEl);
    return () => {
      resizeObserver.disconnect();
    };
  });

  const resolvedSnapPoints = $derived.by<ResolvedDrawerSnapPoint[]>(() => {
    const snapPoints = drawer.snapPoints;
    const popupHeight = drawer.popupHeight;
    if (!snapPoints || viewportHeight <= 0 || popupHeight <= 0) {
      return [];
    }

    // Work backwards so the last snap point wins when heights are within a pixel.
    return snapPoints
      .reduceRight<ResolvedDrawerSnapPoint[]>((points, value) => {
        const height = resolveSnapPointHeight(value, viewportHeight, rootFontSize, popupHeight);
        if (height !== null && !points.some((point) => Math.abs(point.height - height) <= 1)) {
          points.push({ value, height, offset: popupHeight - height });
        }
        return points;
      }, [])
      .reverse();
  });

  const resolvedActiveSnapPoint = $derived.by(() => {
    const activeSnapPoint = drawer.activeSnapPoint;
    if (activeSnapPoint === null) {
      return undefined;
    }

    const exactMatch = resolvedSnapPoints.find((point) => Object.is(point.value, activeSnapPoint));
    if (exactMatch) {
      return exactMatch;
    }

    const height = resolveSnapPointHeight(
      activeSnapPoint,
      viewportHeight,
      rootFontSize,
      drawer.popupHeight,
    );
    if (height === null) {
      return undefined;
    }

    return resolvedSnapPoints[
      closestSnapPointIndex(
        resolvedSnapPoints.map((point) => point.height),
        height,
      )
    ];
  });

  return {
    get snapPoints() {
      return drawer.snapPoints;
    },
    get activeSnapPoint() {
      return drawer.activeSnapPoint;
    },
    get setActiveSnapPoint() {
      return drawer.setActiveSnapPoint;
    },
    get popupHeight() {
      return drawer.popupHeight;
    },
    get viewportHeight() {
      return viewportHeight;
    },
    get resolvedSnapPoints() {
      return resolvedSnapPoints;
    },
    get activeSnapPointOffset() {
      return resolvedActiveSnapPoint?.offset ?? null;
    },
  };
}
