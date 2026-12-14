import { untrack } from 'svelte';
import {
  autoUpdate,
  computePosition,
  type AutoUpdateOptions,
  type Middleware,
  type MiddlewareData,
  type Placement,
  type Strategy,
} from '@floating-ui/dom';
import { ownerWindow } from '../utils/owner.js';
import type { StyleProperties } from '../types/index.js';
import { useFloatingTree, type FloatingTreeStore } from './FloatingTreeContext.svelte.js';
import type { FloatingContext, FloatingRootContext, ReferenceType } from './types.js';

export function roundByDPR(element: Element | null, value: number): number {
  const dpr = element ? ownerWindow(element).devicePixelRatio || 1 : 1;
  return Math.round(value * dpr) / dpr;
}

export interface CreateFloatingOptions {
  rootContext: FloatingRootContext;
  open?: () => boolean | undefined;
  placement?: () => Placement;
  strategy?: () => Strategy;
  middleware?: () => Array<Middleware | null | undefined | false>;
  transform?: () => boolean;
  autoUpdateOptions?: () => AutoUpdateOptions | undefined;
  whileElementsMounted?: boolean | (() => boolean);
  nodeId?: () => string | undefined;
  externalTree?: FloatingTreeStore | undefined;
}

export interface CreateFloatingReturn {
  readonly x: number;
  readonly y: number;
  readonly placement: Placement;
  readonly strategy: Strategy;
  readonly middlewareData: MiddlewareData;
  readonly isPositioned: boolean;
  readonly floatingStyles: StyleProperties;
  readonly context: FloatingContext;
  update: () => void;
}

export function createFloating(options: CreateFloatingOptions): CreateFloatingReturn {
  const store = options.rootContext;
  const tree = useFloatingTree(options.externalTree);

  let x = $state(0);
  let y = $state(0);
  let placement = $state<Placement>(untrack(() => options.placement?.() ?? 'bottom'));
  let strategy = $state<Strategy>(untrack(() => options.strategy?.() ?? 'absolute'));
  let middlewareData = $state.raw<MiddlewareData>({});
  let isPositioned = $state(false);

  let updateVersion = 0;

  function getOpen(): boolean | undefined {
    return options.open ? options.open() : store.open;
  }

  function update(): void {
    const reference = untrack(() => store.referenceElement);
    const floating = untrack(() => store.floatingElement);
    if (!reference || !floating) {
      return;
    }

    const reqPlacement = untrack(() => options.placement?.() ?? 'bottom');
    const reqStrategy = untrack(() => options.strategy?.() ?? 'absolute');
    const reqMiddleware = untrack(() => options.middleware?.() ?? []);
    const version = ++updateVersion;

    void computePosition(reference, floating, {
      placement: reqPlacement,
      strategy: reqStrategy,
      middleware: reqMiddleware,
    }).then((result) => {
      if (version !== updateVersion) {
        return;
      }
      const openVal = untrack(getOpen);
      x = result.x;
      y = result.y;
      placement = result.placement;
      strategy = result.strategy;
      middlewareData = result.middlewareData;
      if (openVal !== false) {
        isPositioned = true;
      }
    });
  }

  $effect.pre(() => {
    const open = getOpen();
    if (open === false && isPositioned) {
      isPositioned = false;
    }
  });

  // Trigger computePosition when inputs change and run autoUpdate when mounted
  $effect(() => {
    const reference = store.referenceElement;
    const floating = store.floatingElement;
    const open = getOpen();
    // Track reactive placement/strategy/middleware so changes re-run computePosition
    void options.placement?.();
    void options.strategy?.();
    void options.middleware?.();
    const autoOpts = options.autoUpdateOptions?.();
    const useWhileMounted =
      typeof options.whileElementsMounted === 'function'
        ? options.whileElementsMounted()
        : (options.whileElementsMounted ?? true);

    if (!reference || !floating) {
      return undefined;
    }

    if (open === false) {
      return undefined;
    }

    if (useWhileMounted) {
      return autoUpdate(reference, floating, update, autoOpts);
    }

    update();
    return undefined;
  });

  const floatingStyles = $derived.by<StyleProperties>(() => {
    const floating = store.floatingElement;
    const useTransform = options.transform?.() ?? true;
    const initialStyles: StyleProperties = {
      position: strategy,
      left: 0,
      top: 0,
    };

    if (!floating) {
      return initialStyles;
    }

    const roundedX = roundByDPR(floating, x);
    const roundedY = roundByDPR(floating, y);

    if (useTransform) {
      return {
        ...initialStyles,
        transform: `translate(${roundedX}px, ${roundedY}px)`,
        ...(ownerWindow(floating).devicePixelRatio >= 1.5 ? { willChange: 'transform' } : {}),
      };
    }

    return {
      position: strategy,
      left: `${roundedX}px`,
      top: `${roundedY}px`,
    };
  });

  const context: FloatingContext = {
    get x() {
      return x;
    },
    get y() {
      return y;
    },
    get placement() {
      return placement;
    },
    get strategy() {
      return strategy;
    },
    get middlewareData() {
      return middlewareData;
    },
    get isPositioned() {
      return isPositioned;
    },
    get open() {
      return store.open;
    },
    get floatingId() {
      return store.floatingId;
    },
    get nodeId() {
      return options.nodeId?.();
    },
    events: store.context.events,
    dataRef: store.context.dataRef,
    rootStore: store,
    elements: {
      get reference(): ReferenceType | null {
        return store.positionReference ?? store.referenceElement;
      },
      get floating(): HTMLElement | null {
        return store.floatingElement;
      },
      get domReference(): Element | null {
        return store.domReferenceElement;
      },
    },
    onOpenChange: store.setOpen,
    update,
  };

  $effect.pre(() => {
    store.context.dataRef.current.floatingContext = context;
    const nodeId = options.nodeId?.();
    if (tree && nodeId) {
      const node = tree.nodes.find((n) => n.id === nodeId);
      if (node) {
        node.context = context;
      }
    }
  });

  return {
    get x() {
      return x;
    },
    get y() {
      return y;
    },
    get placement() {
      return placement;
    },
    get strategy() {
      return strategy;
    },
    get middlewareData() {
      return middlewareData;
    },
    get isPositioned() {
      return isPositioned;
    },
    get floatingStyles() {
      return floatingStyles;
    },
    context,
    update,
  };
}
