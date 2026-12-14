import { untrack } from 'svelte';
import { createControllableState } from '../../internals/createControllableState.svelte.js';
import { createTransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import type {
  CollapsibleRootChangeEventDetails,
  CollapsibleRootState,
} from '../types.js';
import type { CollapsibleRootContextValue } from './CollapsibleRootContext.svelte.js';

export interface CreateCollapsibleRootOptions {
  open: () => boolean | undefined;
  onOpenPropWrite: (next: boolean) => void;
  defaultOpen: () => boolean;
  disabled: () => boolean;
  defaultPanelId: string;
  onOpenChange?: (open: boolean, eventDetails: CollapsibleRootChangeEventDetails) => void;
}

export function createCollapsibleRoot(
  options: CreateCollapsibleRootOptions,
): CollapsibleRootContextValue {
  const openState = createControllableState<boolean>({
    prop: options.open,
    onPropWrite: options.onOpenPropWrite,
    defaultValue: options.defaultOpen,
    name: 'Collapsible',
    state: 'open',
  });

  const transition = createTransitionStatus(
    () => openState.current,
    () => true,
    () => true,
  );
  let registeredPanelId = $state<string | null | undefined>(undefined);

  const panelId = $derived(
    registeredPanelId === null ? undefined : (registeredPanelId ?? options.defaultPanelId),
  );

  function notifyOpenChange(
    nextOpen: boolean,
    eventDetails: CollapsibleRootChangeEventDetails,
  ): void {
    options.onOpenChange?.(nextOpen, eventDetails);
  }

  function handleTrigger(event: MouseEvent | KeyboardEvent): void {
    const nextOpen = !openState.current;
    const details = createChangeEventDetails(REASONS.triggerPress, event);
    notifyOpenChange(nextOpen, details);
    if (details.isCanceled) {
      return;
    }
    openState.set(nextOpen);
  }

  const componentState = $derived<CollapsibleRootState>({
    open: openState.current,
    disabled: options.disabled(),
    transitionStatus: transition.transitionStatus,
  });

  return {
    defaultPanelId: options.defaultPanelId,
    get panelId() {
      return panelId;
    },
    get open() {
      return openState.current;
    },
    get mounted() {
      return transition.mounted;
    },
    get disabled() {
      return options.disabled();
    },
    get transitionStatus() {
      return transition.transitionStatus;
    },
    get state() {
      return componentState;
    },
    setMounted: transition.setMounted,
    setOpen(nextOpen) {
      openState.set(nextOpen);
    },
    setPanelIdState(updater) {
      untrack(() => {
        registeredPanelId = updater(registeredPanelId);
      });
    },
    onOpenChange: notifyOpenChange,
    handleTrigger,
  };
}
