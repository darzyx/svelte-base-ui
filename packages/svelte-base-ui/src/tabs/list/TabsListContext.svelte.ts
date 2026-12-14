import { createContext } from 'svelte';

export interface TabsListContextValue {
  readonly activateOnFocus: boolean;
  readonly tabsListElement: HTMLElement | null;
  registerIndicatorUpdateListener: (listener: () => void) => () => void;
  registerTabResizeObserverElement: (element: HTMLElement) => () => void;
}

const [getTabsListInternal, setTabsListInternal] = createContext<TabsListContextValue>();

export function setTabsListContext(value: TabsListContextValue): void {
  setTabsListInternal(value);
}

export function useTabsListContext(): TabsListContextValue {
  const ctx = getTabsListInternal();
  if (!ctx) {
    throw new Error(
      'Base UI: TabsListContext is missing. Tab and Indicator must be placed within <Tabs.List>.',
    );
  }
  return ctx;
}
