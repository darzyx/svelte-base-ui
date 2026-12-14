import { untrack } from 'svelte';
import { addEventListener } from '../../utils/addEventListener.js';
import { ownerWindow } from '../../utils/owner.js';
import { warn } from '../../utils/log.js';
import { isDev } from '../../utils/env.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import { createAnimationsFinished } from '../../internals/createAnimationsFinished.svelte.js';
import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
import type { TransitionStatus } from '../../internals/stateAttributesMapping.js';
import type { HTMLProps } from '../../types/index.js';
import type { CollapsibleRootChangeEventDetails } from '../types.js';

type AnimationType = 'css-transition' | 'css-animation' | 'none';

interface Dimensions {
  height: number | undefined;
  width: number | undefined;
}

const EMPTY_DIMENSIONS: Dimensions = { height: undefined, width: undefined };

function getDimensions(element: HTMLElement): Dimensions {
  return {
    height: element.scrollHeight,
    width: element.scrollWidth,
  };
}

function hasNonZeroDuration(value: string): boolean {
  return value
    .split(',')
    .map((part) => part.trim())
    .some((part) => part !== '' && Number.parseFloat(part) > 0);
}

function getAnimationType(
  element: HTMLElement,
  hasSuppressedMountAnimation: boolean,
): AnimationType {
  const panelStyles = ownerWindow(element).getComputedStyle(element);
  const hasAnimation =
    (panelStyles.animationName
      .split(',')
      .map((name) => name.trim())
      .some((name) => name !== '' && name !== 'none') ||
      hasSuppressedMountAnimation) &&
    hasNonZeroDuration(panelStyles.animationDuration);
  const hasTransition = hasNonZeroDuration(panelStyles.transitionDuration);

  if (hasAnimation && hasTransition) {
    if (isDev()) {
      warn(
        'CSS transitions and CSS animations both detected on Collapsible or Accordion panel.',
        'Only one of either animation type should be used.',
      );
    }
    return 'css-transition';
  }
  if (hasTransition) return 'css-transition';
  if (hasAnimation) return 'css-animation';
  return 'none';
}

function setTemporaryStyle(element: HTMLElement, property: string, value: string): () => void {
  const previousValue = element.style.getPropertyValue(property);
  const previousPriority = element.style.getPropertyPriority(property);
  element.style.setProperty(property, value);
  return () => {
    if (previousValue === '') {
      element.style.removeProperty(property);
    } else {
      element.style.setProperty(property, previousValue, previousPriority);
    }
  };
}

function resetLayoutStyles(element: HTMLElement): () => void {
  const original = {
    'justify-content': element.style.justifyContent,
    'align-items': element.style.alignItems,
    'align-content': element.style.alignContent,
    'justify-items': element.style.justifyItems,
  };
  for (const key of Object.keys(original)) {
    element.style.setProperty(key, 'initial', 'important');
  }
  function restore() {
    for (const [key, value] of Object.entries(original)) {
      if (value === '') {
        element.style.removeProperty(key);
      } else {
        element.style.setProperty(key, value);
      }
    }
  }
  const frame = requestAnimationFrame(restore);
  return () => {
    cancelAnimationFrame(frame);
    restore();
  };
}

export interface CreateCollapsiblePanelOptions {
  getElement: () => HTMLDivElement | null;
  getHiddenUntilFound: () => boolean;
  getId: () => string | undefined;
  getKeepMounted: () => boolean;
  getMounted: () => boolean;
  getOpen: () => boolean;
  getTransitionStatus: () => TransitionStatus;
  setMounted: (next: boolean) => void;
  setOpen: (next: boolean) => void;
  onOpenChange: (open: boolean, eventDetails: CollapsibleRootChangeEventDetails) => void;
}

export function createCollapsiblePanel(options: CreateCollapsiblePanelOptions) {
  let animationType: AnimationType | null = null;
  let dimensions = $state<Dimensions>(EMPTY_DIMENSIONS);
  let lastMeasuredDimensions: Dimensions = EMPTY_DIMENSIONS;
  let shouldSkipNextOpen = false;
  let shouldPreventMountAnimation = $state(untrack(() => options.getOpen()));
  let forcePanelIdle = $state(false);
  let pendingTemporaryStyleRestore: (() => void) | null = null;

  const runOnceCloseAnimationsFinish = createAnimationsFinished(options.getElement);

  const hidden = $derived(!options.getOpen() && !options.getMounted());
  const panelTransitionStatus = $derived<TransitionStatus>(
    forcePanelIdle ? 'idle' : options.getTransitionStatus(),
  );
  const shouldPreventOpenAnimation = $derived(options.getOpen() && shouldPreventMountAnimation);

  const renderedDimensions = $derived(
    !options.getOpen() &&
      options.getMounted() &&
      animationType === 'css-animation' &&
      dimensions.height === undefined &&
      dimensions.width === undefined
      ? lastMeasuredDimensions
      : dimensions,
  );

  const shouldPersistHiddenTransitionStyles = $derived(
    options.getHiddenUntilFound() && hidden && animationType !== 'css-animation',
  );

  function setDimensions(next: Dimensions, cache = true): void {
    if (cache) {
      lastMeasuredDimensions = next;
    }
    dimensions = next;
  }

  function restorePendingTemporaryStyle(): void {
    pendingTemporaryStyleRestore?.();
    pendingTemporaryStyleRestore = null;
  }

  function setPendingTemporaryStyleRestore(restore: () => void): void {
    restorePendingTemporaryStyle();
    pendingTemporaryStyleRestore = () => {
      pendingTemporaryStyleRestore = null;
      restore();
    };
  }

  $effect.pre(() => {
    if (!forcePanelIdle || options.getTransitionStatus() === 'starting') {
      return;
    }
    forcePanelIdle = false;
  });

  $effect(() => {
    return () => {
      restorePendingTemporaryStyle();
    };
  });

  $effect(() => {
    const open = options.getOpen();
    const mounted = options.getMounted();
    const transitionStatus = options.getTransitionStatus();
    const preventOpenAnim = shouldPreventOpenAnimation;
    const panel = options.getElement();

    if (!open) {
      shouldPreventMountAnimation = false;
    }

    if (!panel) {
      return undefined;
    }

    if (!open && pendingTemporaryStyleRestore) {
      restorePendingTemporaryStyle();
    }

    const detected = getAnimationType(panel, preventOpenAnim);
    animationType = detected;

    if (
      open &&
      transitionStatus === 'idle' &&
      shouldPreventMountAnimation &&
      detected === 'css-animation'
    ) {
      lastMeasuredDimensions = getDimensions(panel);
      return undefined;
    }

    if (open && transitionStatus === 'starting') {
      const skipNextOpen = shouldSkipNextOpen;
      shouldSkipNextOpen = false;

      if (detected === 'none') {
        setDimensions(getDimensions(panel));
        forcePanelIdle = true;
        return undefined;
      }

      if (detected === 'css-transition') {
        const restoreLayout = resetLayoutStyles(panel);
        setDimensions(getDimensions(panel));
        if (!skipNextOpen) {
          return restoreLayout;
        }
        const restoreDuration = setTemporaryStyle(panel, 'transition-duration', '0s');
        setPendingTemporaryStyleRestore(restoreDuration);
        forcePanelIdle = true;
        return restoreLayout;
      }

      setDimensions(getDimensions(panel));
      const restoreAnimName = setTemporaryStyle(panel, 'animation-name', 'none');
      if (!skipNextOpen) {
        restoreAnimName();
        return undefined;
      }
      const restoreAnimDuration = setTemporaryStyle(panel, 'animation-duration', '0s');
      restoreAnimName();
      setPendingTemporaryStyleRestore(restoreAnimDuration);
      forcePanelIdle = true;
      return undefined;
    }

    if (!open && mounted && (transitionStatus === 'idle' || transitionStatus === 'starting')) {
      if (detected === 'none') {
        setDimensions(EMPTY_DIMENSIONS, false);
        options.setMounted(false);
        return undefined;
      }
      setDimensions(getDimensions(panel));
      return undefined;
    }

    if (transitionStatus !== 'ending') {
      return undefined;
    }

    if (detected === 'none') {
      options.setMounted(false);
      return undefined;
    }

    const nextDims = getDimensions(panel);
    if ((nextDims.height ?? 0) <= 0 && (nextDims.width ?? 0) <= 0) {
      options.setMounted(false);
      return undefined;
    }

    setDimensions(nextDims);
    if (detected === 'css-animation') {
      const restoreAnimName = setTemporaryStyle(panel, 'animation-name', 'none');
      restoreAnimName();
    }
    return undefined;
  });

  createOpenChangeComplete({
    enabled: () => options.getOpen() && options.getMounted() && panelTransitionStatus === 'idle',
    open: () => true,
    getElement: options.getElement,
    onComplete: () => {
      if (!options.getOpen()) {
        return;
      }
      setDimensions(EMPTY_DIMENSIONS, false);
    },
  });

  $effect(() => {
    if (options.getOpen() || !options.getMounted() || panelTransitionStatus !== 'ending') {
      return undefined;
    }
    const panel = options.getElement();
    if (!panel) {
      options.setMounted(false);
      setDimensions(EMPTY_DIMENSIONS, false);
      return undefined;
    }
    const abortController = new AbortController();
    const frame = requestAnimationFrame(() => {
      runOnceCloseAnimationsFinish(() => {
        if (options.getOpen()) return;
        options.setMounted(false);
        setDimensions(EMPTY_DIMENSIONS, false);
      }, abortController.signal);
    });
    return () => {
      cancelAnimationFrame(frame);
      abortController.abort();
    };
  });

  // Set `hidden="until-found"` cleanly when hiddenUntilFound is enabled
  $effect.pre(() => {
    const panel = options.getElement();
    if (!panel || !options.getHiddenUntilFound() || !hidden) {
      return;
    }
    panel.setAttribute('hidden', 'until-found');
  });

  // Listen for `beforematch` so browser Find-in-Page expands the panel
  $effect(() => {
    const panel = options.getElement();
    if (!panel) {
      return undefined;
    }

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let frameId = -1;

    const scheduleRevealRevert = (revertSkip: boolean, restoreStartingStyle: boolean) => {
      timeoutId = setTimeout(() => {
        if (options.getOpen()) return;
        frameId = requestAnimationFrame(() => {
          if (options.getOpen()) return;
          if (revertSkip) shouldSkipNextOpen = false;
          if (restoreStartingStyle) panel.setAttribute('data-starting-style', '');
          panel.setAttribute('hidden', 'until-found');
        });
      }, 0);
    };

    const off = addEventListener(panel, 'beforematch', (event: Event) => {
      const details = createChangeEventDetails(REASONS.none, event);
      options.onOpenChange(true, details);
      if (details.isCanceled) {
        scheduleRevealRevert(false, false);
        return;
      }
      shouldSkipNextOpen = true;
      const hadStartingStyle = panel.hasAttribute('data-starting-style');
      panel.removeAttribute('data-starting-style');
      options.setOpen(true);
      scheduleRevealRevert(true, hadStartingStyle);
    });

    return () => {
      if (timeoutId !== undefined) clearTimeout(timeoutId);
      cancelAnimationFrame(frameId);
      off();
    };
  });

  const shouldRender = $derived(
    options.getKeepMounted() ||
      options.getHiddenUntilFound() ||
      options.getMounted() ||
      options.getOpen(),
  );

  const panelProps = $derived<HTMLProps>({
    ...(shouldPersistHiddenTransitionStyles ? { 'data-starting-style': '' } : undefined),
    hidden: hidden ? (options.getHiddenUntilFound() ? ('until-found' as any) : true) : undefined,
    id: options.getId(),
  });

  return {
    get height() {
      return renderedDimensions.height;
    },
    get width() {
      return renderedDimensions.width;
    },
    get props() {
      return panelProps;
    },
    get shouldPreventOpenAnimation() {
      return shouldPreventOpenAnimation;
    },
    get shouldRender() {
      return shouldRender;
    },
    get transitionStatus() {
      return panelTransitionStatus;
    },
  };
}
