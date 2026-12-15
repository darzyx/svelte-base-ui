import { getWindow } from '@floating-ui/utils/dom';
import { addEventListener } from '../../utils/addEventListener.js';
import type {
  ContextData,
  ElementProps,
  FloatingRootContextInput,
  VirtualElement,
} from '../types.js';
import { contains, getTarget } from '../utils/element.js';
import { isMouseLikePointerType } from '../utils/event.js';

function createVirtualElement(
  domElement: Element | null | undefined,
  data: {
    axis: 'x' | 'y' | 'both';
    dataRef: { current: ContextData };
    pointerType: string | undefined;
    x: number | null;
    y: number | null;
  },
): VirtualElement {
  let offsetX: number | null = null;
  let offsetY: number | null = null;
  let isAutoUpdateEvent = false;

  return {
    contextElement: domElement || undefined,
    getBoundingClientRect() {
      const domRect = domElement?.getBoundingClientRect() || {
        width: 0,
        height: 0,
        x: 0,
        y: 0,
      };

      const isXAxis = data.axis === 'x' || data.axis === 'both';
      const isYAxis = data.axis === 'y' || data.axis === 'both';
      const canTrackCursorOnAutoUpdate =
        ['mouseenter', 'mousemove'].includes(data.dataRef.current.openEvent?.type || '') &&
        data.pointerType !== 'touch';

      const width = data.axis === 'y' ? domRect.width : 0;
      const height = data.axis === 'x' ? domRect.height : 0;
      let x = domRect.x;
      let y = domRect.y;

      if (offsetX == null && data.x && isXAxis) {
        offsetX = domRect.x - data.x;
      }
      if (offsetY == null && data.y && isYAxis) {
        offsetY = domRect.y - data.y;
      }

      x -= offsetX || 0;
      y -= offsetY || 0;

      if (!isAutoUpdateEvent || canTrackCursorOnAutoUpdate) {
        x = isXAxis && data.x != null ? data.x : x;
        y = isYAxis && data.y != null ? data.y : y;
      }

      isAutoUpdateEvent = true;

      return {
        width,
        height,
        x,
        y,
        top: y,
        right: x + width,
        bottom: y + height,
        left: x,
      };
    },
  };
}

function isMouseBasedEvent(event: Event | undefined): event is MouseEvent {
  return event != null && (event as MouseEvent).clientX != null;
}

export interface CreateClientPointOptions {
  enabled?: () => boolean;
  axis?: () => 'x' | 'y' | 'both';
}

/**
 * Positions the floating element relative to a client point (such as the mouse cursor).
 */
export function createClientPoint(
  storeInput: FloatingRootContextInput,
  options: CreateClientPointOptions = {},
): () => ElementProps {
  const getStore = typeof storeInput === 'function' ? storeInput : () => storeInput;

  let initial = false;
  let cleanupListener: (() => void) | null = null;
  let pointerType = $state<string | undefined>(undefined);
  let listenerTick = $state(0);

  function setReference(
    newX: number | null,
    newY: number | null,
    referenceElement?: Element | null,
  ): void {
    const store = getStore();
    const { dataRef } = store.context;
    if (initial) {
      return;
    }

    if (dataRef.current.openEvent && !isMouseBasedEvent(dataRef.current.openEvent)) {
      return;
    }

    store.setPositionReference(
      createVirtualElement(referenceElement ?? store.domReferenceElement, {
        x: newX,
        y: newY,
        axis: options.axis?.() ?? 'both',
        dataRef,
        pointerType,
      }),
    );
  }

  function handleReferenceEnterOrMove(event: MouseEvent): void {
    const store = getStore();
    if (!store.open) {
      setReference(event.clientX, event.clientY, event.currentTarget as Element);
    } else if (!cleanupListener) {
      setReference(event.clientX, event.clientY, event.currentTarget as Element);
      listenerTick += 1;
    }
  }

  $effect(() => {
    void listenerTick;
    const store = getStore();
    const { dataRef } = store.context;
    const enabled = options.enabled?.() ?? true;
    const floating = store.floatingElement;
    const domReference = store.domReferenceElement;
    const open = store.open;

    if (!enabled) {
      store.setPositionReference(domReference);
      return undefined;
    }

    const openCheck = isMouseLikePointerType(pointerType) ? floating : open;
    if (!openCheck) {
      return undefined;
    }

    function teardown(): void {
      cleanupListener?.();
      cleanupListener = null;
    }

    const win = getWindow(floating);

    function handleMouseMove(event: MouseEvent): void {
      const target = getTarget(event) as Element | null;
      if (!contains(floating, target)) {
        setReference(event.clientX, event.clientY);
      } else {
        teardown();
      }
    }

    if (!dataRef.current.openEvent || isMouseBasedEvent(dataRef.current.openEvent)) {
      cleanupListener = addEventListener(win, 'mousemove', handleMouseMove);
    } else {
      store.setPositionReference(domReference);
    }

    return teardown;
  });

  $effect(() => {
    const store = getStore();
    return () => {
      store.setPositionReference(null);
    };
  });

  $effect(() => {
    const store = getStore();
    const enabled = options.enabled?.() ?? true;
    if (enabled && !store.floatingElement) {
      initial = false;
    }
    if (!enabled && store.open) {
      initial = true;
    }
  });

  const reference: Record<string, any> = {
    onpointerdown(event: PointerEvent) {
      pointerType = event.pointerType;
    },
    onpointerenter(event: PointerEvent) {
      pointerType = event.pointerType;
    },
    onmousemove: handleReferenceEnterOrMove,
    onmouseenter: handleReferenceEnterOrMove,
  };

  return () => ((options.enabled?.() ?? true) ? { reference, trigger: reference } : {});
}
