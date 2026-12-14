import { createContext } from 'svelte';
import type { AccordionItemState } from '../types.js';

export interface AccordionItemContextValue {
  readonly defaultTriggerId: string;
  readonly triggerId: string | undefined;
  readonly open: boolean;
  readonly state: AccordionItemState;
  setTriggerId: (updater: (prev: string | null | undefined) => string | null | undefined) => void;
}

const [getAccordionItemInternal, setAccordionItemInternal] =
  createContext<AccordionItemContextValue>();

export function setAccordionItemContext(value: AccordionItemContextValue): void {
  setAccordionItemInternal(value);
}

export function useAccordionItemContext(): AccordionItemContextValue {
  let ctx: AccordionItemContextValue | undefined;
  try {
    ctx = getAccordionItemInternal();
  } catch {
    ctx = undefined;
  }
  if (!ctx) {
    throw new Error(
      'Base UI: AccordionItemContext is missing. Accordion parts must be placed within <Accordion.Item>.',
    );
  }
  return ctx;
}
