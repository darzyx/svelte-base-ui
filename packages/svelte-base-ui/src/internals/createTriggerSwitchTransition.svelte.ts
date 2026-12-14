import { untrack } from 'svelte';
import { createAnimationsFinished } from './createAnimationsFinished.svelte.js';

export interface TriggerSwitchStore {
  readonly rawInstantType: string | undefined;
  readonly open: boolean;
  setInstantType(value: 'trigger-change' | undefined): void;
}

export interface CreateTriggerSwitchTransitionParameters {
  store: TriggerSwitchStore;
  domReference: () => Element | null;
  positionerElement: () => HTMLElement | null;
  open: () => boolean;
}

/**
 * Lets a popup positioner animate smoothly while switching between detached triggers,
 * restoring `instantType = 'trigger-change'` once the move animations complete.
 */
export function createTriggerSwitchTransition(
  parameters: CreateTriggerSwitchTransitionParameters,
): void {
  const { store, domReference, positionerElement, open } = parameters;

  let previousTrigger: Element | null = null;
  let pendingSwitch: AbortController | null = null;

  const runOnceAnimationsFinish = createAnimationsFinished(positionerElement);

  $effect.pre(() => {
    if (open()) {
      return;
    }

    pendingSwitch?.abort();
    pendingSwitch = null;

    if (store.rawInstantType === 'trigger-change') {
      store.setInstantType(undefined);
    }
  });

  $effect.pre(() => {
    const currentTrigger = domReference();
    const prev = previousTrigger;

    if (currentTrigger) {
      previousTrigger = currentTrigger;
    }

    if (!prev || !currentTrigger || currentTrigger === prev) {
      return undefined;
    }

    if (!untrack(() => store.open)) {
      return undefined;
    }

    store.setInstantType(undefined);

    const abortController = new AbortController();
    pendingSwitch = abortController;

    runOnceAnimationsFinish(() => {
      if (untrack(() => store.open)) {
        store.setInstantType('trigger-change');
      }
    }, abortController.signal);

    return () => {
      abortController.abort();
    };
  });
}
