import { getContext, setContext } from 'svelte';
import type {
  DrawerSnapPoint,
  DrawerSnapPointChangeEventDetails,
  DrawerSwipeDirection,
} from './types.js';

export interface DrawerVisualState {
  swipeProgress: number;
  frontmostHeight: number;
}

export interface DrawerVisualStateStore {
  getSnapshot: () => DrawerVisualState;
  set: (nextState: Partial<DrawerVisualState>) => void;
  subscribe: (listener: () => void) => () => void;
}

export interface DrawerProviderContextValue {
  readonly active: boolean;
  readonly visualStateStore: DrawerVisualStateStore;
  setDrawerOpen: (drawer: object, open: boolean) => void;
  removeDrawer: (drawer: object) => void;
}

export interface DrawerNestedSwipeProgressStore {
  getSnapshot: () => number;
  subscribe: (listener: () => void) => () => void;
}

export interface DrawerRootContextValue {
  readonly swipeDirection: DrawerSwipeDirection;
  readonly swipeAreaActiveRef: { current: boolean };
  readonly snapToSequentialPoints: boolean;
  readonly snapPoints: Array<DrawerSnapPoint> | undefined;
  readonly activeSnapPoint: DrawerSnapPoint | null;
  readonly frontmostHeight: number;
  readonly popupHeight: number;
  readonly hasNestedDrawer: boolean;
  readonly nestedSwiping: boolean;
  readonly nestedSwipeProgressStore: DrawerNestedSwipeProgressStore;
  setActiveSnapPoint: (
    next: DrawerSnapPoint | null,
    details?: DrawerSnapPointChangeEventDetails,
  ) => void;
  onPopupHeightChange: (height: number) => void;
  onNestedFrontmostHeightChange: (height: number) => void;
  onNestedDrawerPresenceChange: (present: boolean) => void;
  onNestedSwipingChange: (swiping: boolean) => void;
  onNestedSwipeProgressChange: (progress: number) => void;
  notifyParentFrontmostHeight?: ((height: number) => void) | undefined;
  notifyParentSwipingChange?: ((swiping: boolean) => void) | undefined;
  notifyParentSwipeProgressChange?: ((progress: number) => void) | undefined;
  notifyParentHasNestedDrawer?: ((present: boolean) => void) | undefined;
}

export interface DrawerViewportContextValue {
  readonly swiping: boolean;
  readonly swipeStrength: number | null;
  getDragStyles: () => Record<string, string | undefined>;
  setSwipeDismissed: (dismissed: boolean) => void;
}

export interface DrawerVirtualKeyboardContextValue {
  onTouchStart: (event: TouchEvent) => void;
  onTouchMove: (event: TouchEvent) => void;
  onTouchEnd: (event: TouchEvent) => void;
  onTouchCancel: () => void;
}

const DRAWER_PROVIDER_KEY = Symbol('DrawerProviderContext');
const DRAWER_ROOT_KEY = Symbol('DrawerRootContext');
const DRAWER_VIEWPORT_KEY = Symbol('DrawerViewportContext');
const DRAWER_VK_KEY = Symbol('DrawerVirtualKeyboardContext');

export function setDrawerProviderContext(value: DrawerProviderContextValue): void {
  setContext(DRAWER_PROVIDER_KEY, value);
}

export function useDrawerProviderContext(): DrawerProviderContextValue | null {
  return getContext<DrawerProviderContextValue | undefined>(DRAWER_PROVIDER_KEY) ?? null;
}

export function setDrawerRootContext(value: DrawerRootContextValue): void {
  setContext(DRAWER_ROOT_KEY, value);
}

export function useDrawerRootContext(optional?: false): DrawerRootContextValue;
export function useDrawerRootContext(optional: true): DrawerRootContextValue | null;
export function useDrawerRootContext(optional = false): DrawerRootContextValue | null {
  const ctx = getContext<DrawerRootContextValue | undefined>(DRAWER_ROOT_KEY);
  if (!ctx && !optional) {
    throw new Error(
      'Base UI: DrawerRootContext is missing. Drawer parts must be placed within <Drawer.Root>.',
    );
  }
  return ctx ?? null;
}

export function setDrawerViewportContext(value: DrawerViewportContextValue): void {
  setContext(DRAWER_VIEWPORT_KEY, value);
}

export function useDrawerViewportContext(): DrawerViewportContextValue | null {
  return getContext<DrawerViewportContextValue | undefined>(DRAWER_VIEWPORT_KEY) ?? null;
}

export function setDrawerVirtualKeyboardContext(value: DrawerVirtualKeyboardContextValue): void {
  setContext(DRAWER_VK_KEY, value);
}

export function useDrawerVirtualKeyboardContext(): DrawerVirtualKeyboardContextValue | null {
  return getContext<DrawerVirtualKeyboardContextValue | undefined>(DRAWER_VK_KEY) ?? null;
}
