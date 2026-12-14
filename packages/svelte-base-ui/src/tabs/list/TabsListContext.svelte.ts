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
  let ctx: TabsListContextValue | undefined;
  try {
    ctx = getTabsListInternal();
  } catch {
    ctx = undefined;
  }
  if (!ctx) {
    throw new Error(
      'Base UI: TabsListContext is missing. TabsList parts must be placed within <Tabs.List>.',
    );
  }
  return ctx;
}
