import { getContext, setContext } from 'svelte';
import type { FloatingRootStore } from '../floating/FloatingRootStore.svelte.js';
import type { ElementProps } from '../floating/types.js';
import type { Align, Side } from '../internals/createAnchorPositioning.svelte.js';
import type { TransitionStatus } from '../internals/createTransitionStatus.svelte.js';
import type { Orientation, StyleProperties } from '../types/index.js';
import type {
  NavigationMenuActivationDirection,
  NavigationMenuRootChangeEventDetails,
} from './types.js';

const NAV_ROOT_KEY = Symbol('BaseUINavigationMenuRootContext');
const NAV_TREE_KEY = Symbol('BaseUINavigationMenuTreeContext');
const NAV_ITEM_KEY = Symbol('BaseUINavigationMenuItemContext');
const NAV_POSITIONER_KEY = Symbol('BaseUINavigationMenuPositionerContext');
const NAV_PORTAL_KEY = Symbol('BaseUINavigationMenuPortalContext');
const NAV_DISMISS_KEY = Symbol('BaseUINavigationMenuDismissContext');

export interface NavigationMenuPopupAutoSizeResetState {
  abortController: AbortController | null;
  owner: any;
}

export interface NavigationMenuRootContextValue {
  readonly open: boolean;
  readonly value: any;
  setValue(
    nextValue: any,
    eventDetails: Omit<NavigationMenuRootChangeEventDetails, 'preventUnmountOnClose'>,
  ): void;
  readonly mounted: boolean;
  readonly transitionStatus: TransitionStatus;
  readonly positionerElement: HTMLElement | null;
  setPositionerElement(el: HTMLElement | null): void;
  readonly popupElement: HTMLElement | null;
  setPopupElement(el: HTMLElement | null): void;
  readonly viewportElement: HTMLElement | null;
  setViewportElement(el: HTMLElement | null): void;
  readonly viewportTargetElement: HTMLElement | null;
  setViewportTargetElement(el: HTMLElement | null): void;
  readonly activationDirection: NavigationMenuActivationDirection;
  setActivationDirection(dir: NavigationMenuActivationDirection): void;
  readonly floatingRootContext: FloatingRootStore | undefined;
  setFloatingRootContext(ctx: FloatingRootStore | undefined): void;
  readonly currentContentRef: { current: HTMLDivElement | null };
  readonly nested: boolean;
  readonly rootRef: { current: HTMLElement | null };
  readonly beforeInsideRef: { current: HTMLSpanElement | null };
  readonly afterInsideRef: { current: HTMLSpanElement | null };
  readonly beforeOutsideRef: { current: HTMLSpanElement | null };
  readonly afterOutsideRef: { current: HTMLSpanElement | null };
  readonly prevTriggerElementRef: { current: Element | null | undefined };
  readonly popupAutoSizeResetRef: { current: NavigationMenuPopupAutoSizeResetState };
  readonly delay: number;
  readonly closeDelay: number;
  readonly orientation: Orientation;
  readonly viewportInert: boolean;
  setViewportInert(inert: boolean): void;
  readonly onOpenChangeComplete?: ((open: boolean) => void) | undefined;
}

export function setNavigationMenuRootContext(value: NavigationMenuRootContextValue): void {
  setContext(NAV_ROOT_KEY, value);
}

export function useNavigationMenuRootContext(optional?: false): NavigationMenuRootContextValue;
export function useNavigationMenuRootContext(optional: true): NavigationMenuRootContextValue | null;
export function useNavigationMenuRootContext(
  optional = false,
): NavigationMenuRootContextValue | null {
  const ctx = getContext<NavigationMenuRootContextValue | undefined>(NAV_ROOT_KEY) ?? null;
  if (!ctx && !optional) {
    throw new Error(
      'Base UI: NavigationMenuRootContext is missing. Navigation Menu parts must be placed within <NavigationMenu.Root>.',
    );
  }
  return ctx;
}

export function setNavigationMenuTreeContext(nodeId: string | undefined): void {
  setContext(NAV_TREE_KEY, nodeId);
}

export function useNavigationMenuTreeContext(): string | undefined {
  return getContext<string | undefined>(NAV_TREE_KEY);
}

export interface NavigationMenuItemContextValue {
  readonly value: any;
  readonly open: boolean;
  readonly contentId: string;
}

export function setNavigationMenuItemContext(value: NavigationMenuItemContextValue): void {
  setContext(NAV_ITEM_KEY, value);
}

export function useNavigationMenuItemContext(optional?: false): NavigationMenuItemContextValue;
export function useNavigationMenuItemContext(optional: true): NavigationMenuItemContextValue | null;
export function useNavigationMenuItemContext(
  optional = false,
): NavigationMenuItemContextValue | null {
  const ctx = getContext<NavigationMenuItemContextValue | undefined>(NAV_ITEM_KEY) ?? null;
  if (!ctx && !optional) {
    throw new Error(
      'Base UI: NavigationMenuItem parts must be used within a <NavigationMenu.Item>.',
    );
  }
  return ctx;
}

export interface NavigationMenuPositionerContextValue {
  readonly side: Side;
  readonly align: Align;
  readonly anchorHidden: boolean;
  readonly arrowStyles: StyleProperties;
  readonly arrowUncentered: boolean;
  setArrowElement(el: Element | null): void;
}

export function setNavigationMenuPositionerContext(
  value: NavigationMenuPositionerContextValue,
): void {
  setContext(NAV_POSITIONER_KEY, value);
}

export function useNavigationMenuPositionerContext(
  optional?: false,
): NavigationMenuPositionerContextValue;
export function useNavigationMenuPositionerContext(
  optional: true,
): NavigationMenuPositionerContextValue | null;
export function useNavigationMenuPositionerContext(
  optional = false,
): NavigationMenuPositionerContextValue | null {
  const ctx =
    getContext<NavigationMenuPositionerContextValue | undefined>(NAV_POSITIONER_KEY) ?? null;
  if (!ctx && !optional) {
    throw new Error(
      'Base UI: NavigationMenuPositionerContext is missing. NavigationMenuPositioner parts must be placed within <NavigationMenu.Positioner>.',
    );
  }
  return ctx;
}

export interface NavigationMenuPortalContextValue {
  readonly keepMounted: boolean;
}

export function setNavigationMenuPortalContext(value: NavigationMenuPortalContextValue): void {
  setContext(NAV_PORTAL_KEY, value);
}

export function useNavigationMenuPortalContext(): NavigationMenuPortalContextValue {
  const ctx = getContext<NavigationMenuPortalContextValue | undefined>(NAV_PORTAL_KEY);
  if (ctx === undefined) {
    throw new Error('Base UI: <NavigationMenu.Portal> is missing.');
  }
  return ctx;
}

export interface NavigationMenuDismissContextValue {
  readonly dismissProps: ElementProps | undefined;
}

export function setNavigationMenuDismissContext(value: NavigationMenuDismissContextValue): void {
  setContext(NAV_DISMISS_KEY, value);
}

export function useNavigationMenuDismissContext(): NavigationMenuDismissContextValue | null {
  return getContext<NavigationMenuDismissContextValue | undefined>(NAV_DISMISS_KEY) ?? null;
}
