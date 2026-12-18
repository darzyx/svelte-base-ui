import { getContext, setContext, untrack } from 'svelte';
import { Timeout } from '../../utils/timeout.svelte.js';
import type { TooltipStore } from '../store/TooltipStore.svelte.js';

/**
 * The shared state of a `Tooltip.Provider`. Once a tooltip in the group opens, the others open
 * instantly until `timeout` passes after it closes.
 */
export interface TooltipDelayGroup {
  delay: number | undefined;
  closeDelay: number | undefined;
  timeout: number;
  timer: Timeout;
  /**
   * The trigger session keeping the group active, including the timeout after it closes.
   */
  current: { store: TooltipStore<any> } | null;
}

/**
 * Tooltips outside a provider share this group, so only one of them is open at a time. They don't
 * open instantly.
 */
export const DEFAULT_DELAY_GROUP: TooltipDelayGroup = {
  delay: undefined,
  closeDelay: undefined,
  timeout: 0,
  timer: new Timeout(),
  current: null,
};

const TOOLTIP_PROVIDER_KEY = Symbol('TooltipProviderContext');

export function setTooltipProviderContext(value: TooltipDelayGroup): void {
  setContext(TOOLTIP_PROVIDER_KEY, value);
}

export function useTooltipProviderContext(): TooltipDelayGroup {
  return getContext<TooltipDelayGroup | undefined>(TOOLTIP_PROVIDER_KEY) ?? DEFAULT_DELAY_GROUP;
}

export function scheduleTooltipDelayGroupReset(group: TooltipDelayGroup): void {
  const reset = () => {
    group.current = null;
  };

  if (group.timeout) {
    group.timer.start(group.timeout, reset);
  } else {
    group.timer.clear();
    reset();
  }
}

/**
 * Joins a trigger to its provider's delay group, or to the default group outside a provider.
 */
export function createTooltipDelayGroup(
  getStore: () => TooltipStore<any>,
  isOpen: () => boolean,
): TooltipDelayGroup {
  const group = useTooltipProviderContext();

  $effect.pre(() => {
    const open = isOpen();
    const store = getStore();
    if (!open) {
      return undefined;
    }

    const session = { store };
    untrack(() => {
      // A shared tooltip can move to another trigger without closing its store.
      const previous = group.current?.store;
      // During the timeout, the previous tooltip may already have reopened in another group.
      const reopened = group.timer.isStarted() && Boolean(previous?.isOpenSync);
      group.timer.clear();
      group.current = session;

      const instant = previous != null && previous !== store;
      store.setIsInstantPhase(instant);
      if (instant && !reopened) {
        previous.setIsInstantPhase(true);
        previous.closeForSibling();
      }
    });

    return () => {
      if (group.current !== session) {
        return;
      }

      if (store.isOpenSync) {
        // The trigger unmounted or the open tooltip moved to another trigger.
        group.current = null;
      } else {
        store.setIsInstantPhase(false);
        scheduleTooltipDelayGroupReset(group);
      }
    };
  });

  return group;
}
