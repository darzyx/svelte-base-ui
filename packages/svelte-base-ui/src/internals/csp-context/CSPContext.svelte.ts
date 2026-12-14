import { createContext } from 'svelte';

export interface CSPContextValue {
  readonly nonce: string | undefined;
  readonly disableStyleElements: boolean;
}

const DEFAULT_CSP_CONTEXT_VALUE: CSPContextValue = {
  nonce: undefined,
  disableStyleElements: false,
};

const [getCSPContextInternal, setCSPContextInternal] = createContext<CSPContextValue>();

export function setCSPContext(value: CSPContextValue): void {
  setCSPContextInternal(value);
}

export function useCSPContext(): CSPContextValue {
  try {
    return getCSPContextInternal() ?? DEFAULT_CSP_CONTEXT_VALUE;
  } catch {
    return DEFAULT_CSP_CONTEXT_VALUE;
  }
}
