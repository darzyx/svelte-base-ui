import { flushSync, untrack } from 'svelte';
import type { Dimensions } from '@floating-ui/utils';
import { AnimationFrame } from '../animationFrame.svelte.js';
import { ownerDocument } from '../owner.js';
import { createAnimationsFinished } from '../../internals/createAnimationsFinished.svelte.js';
import type { Side } from '../../internals/createAnchorPositioning.svelte.js';
import { useDirection } from '../../direction-provider/index.js';
import { adaptiveOrigin } from '../adaptiveOriginMiddleware.js';
import type { Middleware } from '@floating-ui/dom';
import { createPopupAutoResize } from './createPopupAutoResize.svelte.js';

export interface Offset {
  horizontal: number;
  vertical: number;
}

export interface PopupViewportStore {
  readonly open: boolean;
  readonly mounted: boolean;
  readonly activeTriggerId: string | null;
  readonly activeTriggerElement: Element | null;
  readonly payload: unknown;
  readonly popupElement: HTMLElement | null;
  readonly positionerElement: HTMLElement | null;
  setAdaptiveOrigin(value: Middleware | undefined): void;
}

export interface CreatePopupViewportParameters {
  store: PopupViewportStore;
  side: () => Side;
}

function getValueWithTolerance(
  value: number,
  tolerance: number,
  positiveLabel: string,
  negativeLabel: string,
): string {
  if (value > tolerance) {
    return positiveLabel;
  }
  if (value < -tolerance) {
    return negativeLabel;
  }
  return '';
}

export function getActivationDirection(offset: Offset | null): string | undefined {
  if (!offset) {
    return undefined;
  }
  const h = getValueWithTolerance(offset.horizontal, 5, 'right', 'left');
  const v = getValueWithTolerance(offset.vertical, 5, 'down', 'up');
  return `${h} ${v}`.trim();
}

export function calculateRelativePosition(from: Element, to: Element): Offset {
  const fromRect = from.getBoundingClientRect();
  const toRect = to.getBoundingClientRect();

  const fromCenter = {
    x: fromRect.left + fromRect.width / 2,
    y: fromRect.top + fromRect.height / 2,
  };
  const toCenter = {
    x: toRect.left + toRect.width / 2,
    y: toRect.top + toRect.height / 2,
  };

  return {
    horizontal: toCenter.x - fromCenter.x,
    vertical: toCenter.y - fromCenter.y,
  };
}

/**
 * Coordinates morphing viewport transitions for popups switching between multiple triggers:
 * captures DOM snapshots of previous content, computes `activationDirection`,
 * wires `adaptiveOrigin` and `createPopupAutoResize`, and clears `transitioning`
 * once CSS animations finish.
 */
export function createPopupViewport(parameters: CreatePopupViewportParameters) {
  const { store, side } = parameters;
  const directionState = useDirection();

  let currentContainerEl = $state.raw<HTMLDivElement | null>(null);
  let previousContainerEl = $state.raw<HTMLDivElement | null>(null);
  let capturedNode: HTMLElement | null = null;
  let previousContentNode = $state.raw<HTMLElement | null>(null);
  let previousContentDimensions = $state.raw<Dimensions | null>(null);
  let newTriggerOffset = $state.raw<Offset | null>(null);
  let showStartingStyleAttribute = $state(false);

  let previousOpenTrigger: Element | null = null;
  let lastHandledTrigger: Element | null = null;

  // Content key bumps on trigger switch (and again if payload arrives a tick later)
  let contentKeyCounter = $state(0);
  let previousActiveTriggerId = untrack(() => store.activeTriggerId);
  let previousPayload = untrack(() => store.payload);
  let pendingPayloadUpdate = false;

  $effect.pre(() => {
    const activeTriggerId = store.activeTriggerId;
    const payload = store.payload;
    const triggerIdChanged = activeTriggerId !== previousActiveTriggerId;
    const payloadChanged = payload !== previousPayload;

    if (triggerIdChanged) {
      contentKeyCounter += 1;
      pendingPayloadUpdate = !payloadChanged;
    } else if (pendingPayloadUpdate && payloadChanged) {
      contentKeyCounter += 1;
      pendingPayloadUpdate = false;
    }

    previousActiveTriggerId = activeTriggerId;
    previousPayload = payload;
  });

  const currentContentKey = $derived(`${store.activeTriggerId ?? 'current'}-${contentKeyCounter}`);

  // Enable adaptiveOrigin on the store while Viewport is mounted
  $effect.pre(() => {
    store.setAdaptiveOrigin(adaptiveOrigin);
    return () => {
      store.setAdaptiveOrigin(undefined);
    };
  });

  const runOnceAnimationsFinish = createAnimationsFinished(
    () => currentContainerEl,
    () => true,
  );
  const cleanupFrame = AnimationFrame.create();
  let cleanupController: AbortController | null = null;

  $effect(() => {
    return () => {
      cleanupController?.abort();
      cleanupFrame.cancel();
    };
  });

  function armViewportCleanup(): void {
    cleanupController?.abort();
    const controller = new AbortController();
    cleanupController = controller;
    runOnceAnimationsFinish(() => {
      previousContentNode = null;
      previousContentDimensions = null;
    }, controller.signal);
  }

  $effect.pre(() => {
    if (!store.open || !store.mounted) {
      lastHandledTrigger = null;
      previousOpenTrigger = null;
      previousContentNode = null;
      previousContentDimensions = null;
      newTriggerOffset = null;
      showStartingStyleAttribute = false;
      capturedNode = null;
    }
  });

  // Detect trigger switch while open and promote captured snapshot to `previousContentNode`
  $effect.pre(() => {
    const open = store.open;
    const activeTrigger = store.activeTriggerElement;

    if (
      open &&
      activeTrigger &&
      previousOpenTrigger &&
      activeTrigger !== previousOpenTrigger &&
      lastHandledTrigger !== activeTrigger &&
      capturedNode
    ) {
      previousContentNode = capturedNode;
      showStartingStyleAttribute = true;
      newTriggerOffset = calculateRelativePosition(previousOpenTrigger, activeTrigger);
      lastHandledTrigger = activeTrigger;
    }

    if (open && activeTrigger) {
      previousOpenTrigger = activeTrigger;
    }
  });

  // Run starting-style choreography and arm cleanup whenever transitioning content mounts
  $effect.pre(() => {
    void currentContentKey;
    const prevNode = previousContentNode;
    if (prevNode == null) {
      return;
    }

    cleanupController?.abort();
    showStartingStyleAttribute = true;

    cleanupFrame.request(() => {
      flushSync(() => {
        showStartingStyleAttribute = false;
      });
      armViewportCleanup();
    });
  });

  // Capture a DOM clone of current content whenever content/trigger/payload/open updates
  $effect(() => {
    const source = currentContainerEl;
    void currentContentKey;
    void store.payload;
    if (!source || !store.open || !store.mounted) {
      return;
    }

    const wrapper = ownerDocument(source).createElement('div');
    for (const child of Array.from(source.childNodes)) {
      wrapper.appendChild(child.cloneNode(true));
    }
    capturedNode = wrapper;
  });

  // Populate previous container with cloned nodes
  $effect.pre(() => {
    const container = previousContainerEl;
    const prevNode = previousContentNode;
    if (!container || !prevNode) {
      return;
    }
    container.replaceChildren(...Array.from(prevNode.childNodes));
  });

  createPopupAutoResize({
    popupElement: () => store.popupElement,
    positionerElement: () => store.positionerElement,
    mounted: () => store.mounted,
    content: () => store.payload,
    side,
    direction: () => directionState.current,
    onMeasureLayout() {
      currentContainerEl?.style.setProperty('animation', 'none');
      currentContainerEl?.style.setProperty('transition', 'none');
      previousContainerEl?.style.setProperty('display', 'none');
    },
    onMeasureLayoutComplete(previousDimensions) {
      currentContainerEl?.style.removeProperty('animation');
      currentContainerEl?.style.removeProperty('transition');
      previousContainerEl?.style.removeProperty('display');
      if (previousDimensions) {
        previousContentDimensions = previousDimensions;
      }
    },
  });

  const transitioning = $derived(previousContentNode != null);
  const activationDirection = $derived(getActivationDirection(newTriggerOffset));

  return {
    get currentContentKey() {
      return currentContentKey;
    },
    get transitioning() {
      return transitioning;
    },
    get activationDirection() {
      return activationDirection;
    },
    get previousContentDimensions() {
      return previousContentDimensions;
    },
    get showStartingStyleAttribute() {
      return showStartingStyleAttribute;
    },
    setCurrentContainer(el: HTMLDivElement | null) {
      untrack(() => {
        currentContainerEl = el;
      });
    },
    setPreviousContainer(el: HTMLDivElement | null) {
      untrack(() => {
        previousContainerEl = el;
      });
    },
  };
}
