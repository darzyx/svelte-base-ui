import { getContext, setContext } from 'svelte';

export interface TooltipProviderContextValue {
  readonly delay: number | undefined;
}

const TOOLTIP_PROVIDER_KEY = Symbol('TooltipProviderContext');

export function setTooltipProviderContext(value: TooltipProviderContextValue): void {
  setContext(TOOLTIP_PROVIDER_KEY, value);
}

export function useTooltipProviderContext(): TooltipProviderContextValue | undefined {
  return getContext<TooltipProviderContextValue | undefined>(TOOLTIP_PROVIDER_KEY);
}
