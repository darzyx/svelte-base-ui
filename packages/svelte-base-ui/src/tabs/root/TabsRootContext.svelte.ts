import { createContext } from 'svelte';
import type { CompositeMetadata } from '../../internals/composite/index.js';
import type {
  TabsRootChangeEventDetails,
  TabsRootOrientation,
  TabsTabActivationDirection,
  TabsTabMetadata,
  TabsTabValue,
} from '../types.js';

export interface TabsRootContextValue {
  readonly value: TabsTabValue;
  readonly orientation: TabsRootOrientation;
  readonly tabActivationDirection: TabsTabActivationDirection;
  onValueChange: (newValue: TabsTabValue, eventDetails: TabsRootChangeEventDetails) => void;
  setTabMap: (map: Map<HTMLElement, CompositeMetadata<TabsTabMetadata>>) => void;
  getTabElementBySelectedValue: (selectedValue: TabsTabValue) => HTMLElement | null;
  getTabIdByPanelValue: (tabPanelValue: TabsTabValue) => string | undefined;
  getTabPanelIdByValue: (tabValue: TabsTabValue) => string | undefined;
  registerMountedTabPanel: (panelValue: TabsTabValue, panelId: string) => () => void;
  registerPanelElement: (element: HTMLElement) => () => void;
  getPanelIndex: (element: HTMLElement | null) => number;
}

const [getTabsRootInternal, setTabsRootInternal] = createContext<TabsRootContextValue>();

export function setTabsRootContext(value: TabsRootContextValue): void {
  setTabsRootInternal(value);
}

export function useTabsRootContext(): TabsRootContextValue {
  let ctx: TabsRootContextValue | undefined;
  try {
    ctx = getTabsRootInternal();
  } catch {
    ctx = undefined;
  }
  if (!ctx) {
    throw new Error(
      'Base UI: TabsRootContext is missing. Tabs parts must be placed within <Tabs.Root>.',
    );
  }
  return ctx;
}
