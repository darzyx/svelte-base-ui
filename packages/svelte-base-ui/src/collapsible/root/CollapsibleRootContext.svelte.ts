import { createContext } from 'svelte';
import type { TransitionStatus } from '../../internals/stateAttributesMapping.js';
import type { CollapsibleRootChangeEventDetails, CollapsibleRootState } from '../types.js';

export interface CollapsibleRootContextValue {
  readonly defaultPanelId: string;
  readonly panelId: string | undefined;
  readonly open: boolean;
  readonly mounted: boolean;
  readonly disabled: boolean;
  readonly transitionStatus: TransitionStatus;
  readonly state: CollapsibleRootState;
  setMounted: (nextMounted: boolean) => void;
  setOpen: (nextOpen: boolean) => void;
  setPanelIdState: (
    updater: (prev: string | null | undefined) => string | null | undefined,
  ) => void;
  onOpenChange: (open: boolean, eventDetails: CollapsibleRootChangeEventDetails) => void;
  handleTrigger: (event: MouseEvent | KeyboardEvent) => void;
}

const [getCollapsibleRootInternal, setCollapsibleRootInternal] =
  createContext<CollapsibleRootContextValue>();

export function setCollapsibleRootContext(value: CollapsibleRootContextValue): void {
  setCollapsibleRootInternal(value);
}

export function useCollapsibleRootContext(): CollapsibleRootContextValue {
  let ctx: CollapsibleRootContextValue | undefined;
  try {
    ctx = getCollapsibleRootInternal();
  } catch {
    ctx = undefined;
  }
  if (!ctx) {
    throw new Error(
      'Base UI: CollapsibleRootContext is missing. Collapsible parts must be placed within <Collapsible.Root>.',
    );
  }
  return ctx;
}
