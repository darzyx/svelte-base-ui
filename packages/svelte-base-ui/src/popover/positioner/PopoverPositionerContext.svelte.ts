import { getContext, setContext } from 'svelte';
import type { Align, Side } from '../../internals/createAnchorPositioning.svelte.js';
import type { StyleProperties } from '../../types/index.js';

export interface PopoverPositionerContextValue {
  readonly side: Side;
  readonly align: Align;
  readonly arrowStyles: StyleProperties;
  readonly arrowUncentered: boolean;
  setArrowElement: (el: Element | null) => void;
}

const POPOVER_POSITIONER_KEY = Symbol('PopoverPositionerContext');

export function setPopoverPositionerContext(value: PopoverPositionerContextValue): void {
  setContext(POPOVER_POSITIONER_KEY, value);
}

export function usePopoverPositionerContext(): PopoverPositionerContextValue {
  const ctx = getContext<PopoverPositionerContextValue | undefined>(POPOVER_POSITIONER_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: PopoverPositionerContext is missing. PopoverPositioner parts must be placed within <Popover.Positioner>.',
    );
  }
  return ctx;
}
