import { untrack } from 'svelte';
import {
  useMenuFilterGroupContext,
  type MenuFilterRuntime,
} from './MenuFilterState.svelte.js';

export interface CreateFilterItemParams {
  runtime: MenuFilterRuntime | null;
  getLabel: () => string | undefined;
  getRetainGroup?: () => boolean;
}

export interface FilterItemHandle {
  readonly visible: boolean;
  readonly matched: boolean;
  trackElement(node: HTMLElement): () => void;
}

const UNFILTERED_HANDLE: FilterItemHandle = {
  get visible() {
    return true;
  },
  get matched() {
    return true;
  },
  trackElement() {
    return () => {};
  },
};

export function createFilterItem(params: CreateFilterItemParams): FilterItemHandle {
  const { runtime, getLabel, getRetainGroup } = params;
  if (!runtime) {
    return UNFILTERED_HANDLE;
  }

  const groupCtx = useMenuFilterGroupContext();
  const itemId = Symbol('menu-filter-item');

  let domNode: HTMLElement | null = null;
  let cachedText: string | undefined = untrack(() => getLabel());
  let registered = $state(untrack(() => runtime.isItemVisible(itemId)));
  let unregisterFromRuntime: (() => void) | null = null;

  const matched = $derived(runtime.isItemVisible(itemId));

  function ensureRegistered(): void {
    if (unregisterFromRuntime !== null) {
      return;
    }
    unregisterFromRuntime = runtime!.registerItem(itemId, {
      getText() {
        const currentLabel = getLabel();
        if (currentLabel != null) {
          cachedText = currentLabel;
          return currentLabel;
        }
        if (domNode) {
          cachedText = domNode.textContent ?? '';
        }
        return cachedText;
      },
    });
    registered = true;
  }

  // If an explicit label is provided upfront, register immediately; otherwise wait for
  // trackElement(node) so we capture initial DOM textContent before the active query evaluates.
  $effect.pre(() => {
    const label = getLabel();
    if (label != null) {
      if (label !== cachedText) {
        cachedText = label;
        if (unregisterFromRuntime !== null) {
          runtime.notifyItemTextChanged();
        }
      }
      ensureRegistered();
    }
  });

  // Unregister only when the item component itself destroys (NOT when filtered out!)
  $effect.pre(() => {
    return () => {
      unregisterFromRuntime?.();
      unregisterFromRuntime = null;
    };
  });

  // Register with enclosing group (re-runs when retainGroup changes)
  if (groupCtx) {
    $effect.pre(() => {
      const retained = getRetainGroup?.() ?? false;
      return groupCtx.registerItem(itemId, retained);
    });
  }

  function trackElement(node: HTMLElement): () => void {
    domNode = node;
    const unbindElement = runtime!.bindItemElement(itemId, node);
    const label = untrack(() => getLabel());
    if (label == null) {
      const initialText = node.textContent ?? '';
      if (initialText !== cachedText) {
        cachedText = initialText;
        if (unregisterFromRuntime !== null) {
          runtime!.notifyItemTextChanged();
        }
      }
    }
    ensureRegistered();

    let observer: MutationObserver | null = null;
    if (typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(() => {
        if (untrack(() => getLabel()) != null) {
          return;
        }
        const nextText = node.textContent ?? '';
        if (nextText !== cachedText) {
          cachedText = nextText;
          runtime!.notifyItemTextChanged();
        }
      });
      observer.observe(node, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }

    return () => {
      unbindElement();
      observer?.disconnect();
      if (domNode === node) {
        domNode = null;
      }
    };
  }

  return {
    get visible() {
      return !registered || matched;
    },
    get matched() {
      return matched;
    },
    trackElement,
  };
}
