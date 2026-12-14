import { getContext, setContext } from 'svelte';
import type {
  DrawerSnapPoint,
  DrawerSnapPointChangeEventDetails,
  DrawerSwipeDirection,
} from './types.js';

export interface DrawerProviderContextValue {
  readonly active: boolean;
  readonly swipeProgress: number;
  registerActiveDrawer: () => () => void;
  setSwipeProgress: (progress: number) => void;
}

export interface DrawerRootContextValue {
  readonly swipeDirection: DrawerSwipeDirection;
  readonly swiping: boolean;
  readonly swipeProgress: number;
  readonly snapPoints: Array<DrawerSnapPoint> | undefined;
  readonly activeSnapPoint: DrawerSnapPoint | null;
  readonly snapToSequentialPoints: boolean;
  readonly popupHeight: number;
  readonly frontmostHeight: number;
  readonly hasNestedDrawer: boolean;
  setSwiping: (val: boolean) => void;
  setSwipeProgress: (progress: number) => void;
  setActiveSnapPoint: (
    next: DrawerSnapPoint | null,
    details?: DrawerSnapPointChangeEventDetails,
  ) => void;
  onPopupHeightChange: (height: number) => void;
  onNestedFrontmostHeightChange: (height: number) => void;
  onNestedDrawerPresenceChange: (present: boolean) => void;
  onNestedSwipeProgressChange: (progress: number) => void;
}

export interface DrawerVirtualKeyboardContextValue {
  readonly keyboardHeight: number;
}

const DRAWER_PROVIDER_KEY = Symbol('DrawerProviderContext');
const DRAWER_ROOT_KEY = Symbol('DrawerRootContext');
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
    throw new Error('Base UI: Drawer parts must be placed within <Drawer.Root>.');
  }
  return ctx ?? null;
}

export function setDrawerVirtualKeyboardContext(value: DrawerVirtualKeyboardContextValue): void {
  setContext(DRAWER_VK_KEY, value);
}

export function useDrawerVirtualKeyboardContext(): DrawerVirtualKeyboardContextValue | null {
  return getContext<DrawerVirtualKeyboardContextValue | undefined>(DRAWER_VK_KEY) ?? null;
}
