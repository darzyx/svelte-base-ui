import { getContext, setContext } from 'svelte';
import type { TooltipStore } from '../store/TooltipStore.svelte.js';
import type { Align, Side } from '../../internals/createAnchorPositioning.svelte.js';
import type { StyleProperties } from '../../types/index.js';

const TOOLTIP_ROOT_KEY = Symbol('TooltipRootContext');
const TOOLTIP_POSITIONER_KEY = Symbol('TooltipPositionerContext');

export function setTooltipRootContext<Payload = unknown>(store: TooltipStore<Payload>): void {
  setContext(TOOLTIP_ROOT_KEY, store);
}

export function useTooltipRootContext<Payload = unknown>(optional?: false): TooltipStore<Payload>;
export function useTooltipRootContext<Payload = unknown>(
  optional: true,
): TooltipStore<Payload> | null;
export function useTooltipRootContext<Payload = unknown>(
  optional = false,
): TooltipStore<Payload> | null {
  const ctx = getContext<TooltipStore<Payload> | undefined>(TOOLTIP_ROOT_KEY);
  if (!ctx && !optional) {
    throw new Error(
      'Base UI: TooltipRootContext is missing. Tooltip parts must be placed within <Tooltip.Root>.',
    );
  }
  return ctx ?? null;
}

export interface TooltipPositionerContextValue {
  readonly side: Side;
  readonly align: Align;
  readonly arrowStyles: StyleProperties;
  readonly arrowUncentered: boolean;
  setArrowElement: (el: Element | null) => void;
}

export function setTooltipPositionerContext(value: TooltipPositionerContextValue): void {
  setContext(TOOLTIP_POSITIONER_KEY, value);
}

export function useTooltipPositionerContext(): TooltipPositionerContextValue {
  const ctx = getContext<TooltipPositionerContextValue | undefined>(TOOLTIP_POSITIONER_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: TooltipPositionerContext is missing. TooltipPositioner parts must be placed within <Tooltip.Positioner>.',
    );
  }
  return ctx;
}
