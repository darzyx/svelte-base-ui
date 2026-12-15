import type { Dimensions } from '@floating-ui/utils';
import { AnimationFrame } from '../animationFrame.svelte.js';
import { createAnimationsFinished } from '../../internals/createAnimationsFinished.svelte.js';
import { getCssDimensions } from '../getCssDimensions.js';
import type { Side } from '../../internals/createAnchorPositioning.svelte.js';
import * as CommonPopupCssVars from '../CommonPopupCssVars.js';
import * as CommonPositionerCssVars from '../CommonPositionerCssVars.js';

export interface CreatePopupAutoResizeParameters {
  popupElement: () => HTMLElement | null;
  positionerElement: () => HTMLElement | null;
  mounted: () => boolean;
  content: () => unknown;
  onMeasureLayout?: () => void;
  onMeasureLayoutComplete?: (
    previousDimensions: Dimensions | null,
    newDimensions: Dimensions,
  ) => void;
  side: () => Side;
  direction: () => 'ltr' | 'rtl';
}

function getPopupAnchoringStyles(side: Side, direction: 'ltr' | 'rtl'): Record<string, string> {
  const isPhysicalTop = side === 'top';
  const isPhysicalLeft =
    side === 'left' || side === (direction === 'rtl' ? 'inline-end' : 'inline-start');

  if (!isPhysicalTop && !isPhysicalLeft) {
    return {};
  }

  return {
    position: 'absolute',
    [isPhysicalTop ? 'bottom' : 'top']: '0',
    [isPhysicalLeft ? 'right' : 'left']: '0',
  };
}

function overrideElementStyle(element: HTMLElement, property: string, value: string): () => void {
  const originalValue = element.style.getPropertyValue(property);
  element.style.setProperty(property, value);

  return () => {
    if (originalValue) {
      element.style.setProperty(property, originalValue);
    } else {
      element.style.removeProperty(property);
    }
  };
}

function applyElementStyles(element: HTMLElement, styles: Record<string, string>): () => void {
  const restorers: Array<() => void> = [];
  for (const [key, value] of Object.entries(styles)) {
    restorers.push(overrideElementStyle(element, key, value));
  }
  return () => {
    for (const restore of restorers) {
      restore();
    }
  };
}

function setPopupCssSize(popupElement: HTMLElement, size: Dimensions | 'auto'): void {
  const width = size === 'auto' ? 'auto' : `${size.width}px`;
  const height = size === 'auto' ? 'auto' : `${size.height}px`;
  popupElement.style.setProperty(CommonPopupCssVars.popupWidth, width);
  popupElement.style.setProperty(CommonPopupCssVars.popupHeight, height);
}

function setPositionerCssSize(
  positionerElement: HTMLElement,
  size: Dimensions | 'max-content',
): void {
  const width = size === 'max-content' ? 'max-content' : `${size.width}px`;
  const height = size === 'max-content' ? 'max-content' : `${size.height}px`;
  positionerElement.style.setProperty(CommonPositionerCssVars.positionerWidth, width);
  positionerElement.style.setProperty(CommonPositionerCssVars.positionerHeight, height);
}

/**
 * Automatically measures and animates popup dimensions (`--popup-width`, `--popup-height`,
 * `--positioner-width`, `--positioner-height`) when content changes between triggers.
 */
export function createPopupAutoResize(parameters: CreatePopupAutoResizeParameters): void {
  const runOnceAnimationsFinish = createAnimationsFinished(parameters.popupElement, () => true);
  const animationFrame = AnimationFrame.create();
  let committedDimensions: Dimensions | null = null;

  $effect.pre(() => {
    const mounted = parameters.mounted();
    const popupElement = parameters.popupElement();
    const positionerElement = parameters.positionerElement();
    // Track content, side, and direction reactively
    void parameters.content();
    const anchoringStyles = getPopupAnchoringStyles(parameters.side(), parameters.direction());

    if (!mounted) {
      committedDimensions = null;
      return undefined;
    }

    if (!popupElement || !positionerElement) {
      return undefined;
    }

    const restoreAnchoringStyles = applyElementStyles(popupElement, anchoringStyles);

    setPopupCssSize(popupElement, 'auto');

    const restorePopupPosition = overrideElementStyle(popupElement, 'position', 'static');
    const restorePopupTransform = overrideElementStyle(popupElement, 'transform', 'none');
    const restorePopupScale = overrideElementStyle(popupElement, 'scale', '1');
    const restorePositionerAvailableSize = applyElementStyles(positionerElement, {
      [CommonPositionerCssVars.availableWidth]: 'max-content',
      [CommonPositionerCssVars.availableHeight]: 'max-content',
    });

    function restoreMeasurementOverrides(): void {
      restorePopupPosition();
      restorePopupTransform();
      restorePositionerAvailableSize();
      restorePopupScale();
    }

    parameters.onMeasureLayout?.();

    if (committedDimensions === null) {
      setPositionerCssSize(positionerElement, 'max-content');
      const dimensions = getCssDimensions(popupElement);
      committedDimensions = dimensions;
      setPositionerCssSize(positionerElement, dimensions);
      restoreMeasurementOverrides();
      parameters.onMeasureLayoutComplete?.(null, dimensions);
      return restoreAnchoringStyles;
    }

    setPositionerCssSize(positionerElement, 'max-content');
    const previousDimensions = committedDimensions;
    const newDimensions = getCssDimensions(popupElement);
    committedDimensions = newDimensions;

    setPopupCssSize(popupElement, previousDimensions);
    restoreMeasurementOverrides();
    parameters.onMeasureLayoutComplete?.(previousDimensions, newDimensions);

    setPositionerCssSize(positionerElement, newDimensions);

    const abortController = new AbortController();

    animationFrame.request(() => {
      setPopupCssSize(popupElement, newDimensions);

      runOnceAnimationsFinish(() => {
        popupElement.style.setProperty(CommonPopupCssVars.popupWidth, 'auto');
        popupElement.style.setProperty(CommonPopupCssVars.popupHeight, 'auto');
      }, abortController.signal);
    });

    return () => {
      abortController.abort();
      animationFrame.cancel();
      restoreAnchoringStyles();
    };
  });
}
