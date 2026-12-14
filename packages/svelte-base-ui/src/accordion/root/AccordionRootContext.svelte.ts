import { createContext } from 'svelte';
import type {
  AccordionRootChangeEventDetails,
  AccordionRootState,
  AccordionValue,
} from '../types.js';

export interface AccordionRootContextValue<Value = any> {
  readonly value: AccordionValue<Value>;
  readonly disabled: boolean;
  readonly hiddenUntilFound: boolean;
  readonly keepMounted: boolean;
  readonly state: AccordionRootState<Value>;
  handleValueChange: (
    newValue: Value,
    nextOpen: boolean,
    details: AccordionRootChangeEventDetails,
  ) => void;
  registerItem: (element: HTMLElement) => () => void;
  getItemIndex: (element: HTMLElement | null) => number;
}

const [getAccordionRootInternal, setAccordionRootInternal] =
  createContext<AccordionRootContextValue>();

export function setAccordionRootContext<Value = any>(
  value: AccordionRootContextValue<Value>,
): void {
  setAccordionRootInternal(value as AccordionRootContextValue);
}

export function useAccordionRootContext(): AccordionRootContextValue {
  let ctx: AccordionRootContextValue | undefined;
  try {
    ctx = getAccordionRootInternal();
  } catch {
    ctx = undefined;
  }
  if (!ctx) {
    throw new Error(
      'Base UI: AccordionRootContext is missing. Accordion parts must be placed within <Accordion.Root>.',
    );
  }
  return ctx;
}
