import { getContext, setContext } from 'svelte';
import type { FloatingRootStore } from '../floating/FloatingRootStore.svelte.js';
import type { Align, Side } from '../internals/createAnchorPositioning.svelte.js';
import type { TransitionStatus } from '../internals/createTransitionStatus.svelte.js';
import type { Orientation, StyleProperties } from '../types/index.js';
import type {
  NavigationMenuActivationDirection,
  NavigationMenuRootChangeEventReason,
} from './types.js';

const NAV_ROOT_KEY = Symbol('BaseUINavigationMenuRootContext');
const NAV_ITEM_KEY = Symbol('BaseUINavigationMenuItemContext');
const NAV_POSITIONER_KEY = Symbol('BaseUINavigationMenuPositionerContext');

export interface NavigationMenuRootContextValue {
  readonly value: any;
  readonly open: boolean;
  readonly mounted: boolean;
  readonly transitionStatus: TransitionStatus;
  readonly nested: boolean;
  readonly orientation: Orientation;
  readonly delay: number;
  readonly closeDelay: number;
  readonly activationDirection: NavigationMenuActivationDirection;
  readonly floatingRootContext: FloatingRootStore;
  readonly floatingInteractionProps: Record<string, any>;
  readonly activeTriggerElement: HTMLElement | null;
  readonly popupElement: HTMLElement | null;
  readonly positionerElement: HTMLElement | null;
  readonly viewportElement: HTMLElement | null;
  readonly popupId: string;
  readonly stickIfOpen: boolean;
  readonly rootElement: HTMLElement | null;
  setValue(
    nextValue: any,
    reason: NavigationMenuRootChangeEventReason,
    event?: Event,
    triggerEl?: HTMLElement | null,
  ): void;
  scheduleOpen(value: any, triggerEl: HTMLElement, event?: Event): void;
  scheduleClose(event?: Event): void;
  cancelTimers(): void;
  setPopupElement(el: HTMLElement | null): void;
  setPositionerElement(el: HTMLElement | null): void;
  setViewportElement(el: HTMLElement | null): void;
  registerTrigger(value: any, el: HTMLElement): () => void;
  focusTriggerNext(): void;
  onOpenChangeComplete?: ((open: boolean) => void) | undefined;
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
    throw new Error('Base UI: NavigationMenu parts must be rendered inside <NavigationMenu.Root>.');
  }
  return ctx;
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
      'Base UI: <NavigationMenu.Trigger>, <NavigationMenu.Content>, and <NavigationMenu.Icon> must be rendered inside <NavigationMenu.Item>.',
    );
  }
  return ctx;
}

export interface NavigationMenuPositionerContextValue {
  readonly side: Side;
  readonly align: Align;
  readonly arrowStyles: StyleProperties;
  readonly arrowUncentered: boolean;
  setArrowElement(el: Element | null): void;
}

export function setNavigationMenuPositionerContext(
  value: NavigationMenuPositionerContextValue,
): void {
  setContext(NAV_POSITIONER_KEY, value);
}

export function useNavigationMenuPositionerContext(): NavigationMenuPositionerContextValue {
  const ctx = getContext<NavigationMenuPositionerContextValue | undefined>(NAV_POSITIONER_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: <NavigationMenu.Popup> / <NavigationMenu.Arrow> must be rendered inside <NavigationMenu.Positioner>.',
    );
  }
  return ctx;
}
