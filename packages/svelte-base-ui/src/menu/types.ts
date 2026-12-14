import type { Snippet } from 'svelte';
import type { Padding } from '@floating-ui/dom';
import type { BaseUIChangeEventDetails } from '../internals/createBaseUIEventDetails.js';
import type { TransitionStatus } from '../internals/createTransitionStatus.svelte.js';
import type { REASONS } from '../internals/reasons.js';
import type {
  Align,
  AnchorProp,
  Boundary,
  CollisionAvoidance,
  OffsetFunction,
  Side,
} from '../internals/createAnchorPositioning.svelte.js';
import type { PortalContainer, ReturnFocusProp } from '../floating/types.js';
import type { BaseUIComponentProps, Orientation } from '../types/index.js';
import type { MenuHandle } from './store/MenuHandle.js';

export type MenuRootChangeEventReason =
  | typeof REASONS.triggerHover
  | typeof REASONS.triggerFocus
  | typeof REASONS.triggerPress
  | typeof REASONS.outsidePress
  | typeof REASONS.focusOut
  | typeof REASONS.listNavigation
  | typeof REASONS.escapeKey
  | typeof REASONS.itemPress
  | typeof REASONS.closePress
  | typeof REASONS.siblingOpen
  | typeof REASONS.cancelOpen
  | typeof REASONS.imperativeAction
  | typeof REASONS.none;

export type MenuRootChangeEventDetails = BaseUIChangeEventDetails<MenuRootChangeEventReason> & {
  preventUnmountOnClose: () => void;
};

export type MenuInstantType = 'dismiss' | 'click' | 'group' | 'trigger-change' | undefined;

export interface MenuRootProps<Payload = unknown> {
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean, eventDetails: MenuRootChangeEventDetails) => void) | undefined;
  onOpenChangeComplete?: ((open: boolean) => void) | undefined;
  modal?: boolean | undefined;
  disabled?: boolean | undefined;
  orientation?: Orientation | undefined;
  loopFocus?: boolean | undefined;
  highlightItemOnHover?: boolean | undefined;
  closeParentOnEsc?: boolean | undefined;
  handle?: MenuHandle<Payload> | undefined;
  triggerId?: string | null | undefined;
  defaultTriggerId?: string | null | undefined;
  /** @internal set by Menu.SubmenuRoot */
  isSubmenu?: boolean | undefined;
  /** @internal set by ContextMenu.Root */
  isContextMenu?: boolean | undefined;
  children?: Snippet<[{ payload: Payload | undefined }]> | Snippet | undefined;
}

export interface MenuSubmenuRootProps<Payload = unknown> extends Omit<
  MenuRootProps<Payload>,
  'modal'
> {}

export interface MenuTriggerState {
  open: boolean;
  disabled: boolean;
}

export interface MenuTriggerProps<Payload = unknown> extends BaseUIComponentProps<
  'button',
  MenuTriggerState
> {
  id?: string | undefined;
  disabled?: boolean | undefined;
  nativeButton?: boolean | undefined;
  openOnHover?: boolean | undefined;
  delay?: number | undefined;
  closeDelay?: number | undefined;
  handle?: MenuHandle<Payload> | undefined;
  payload?: Payload | undefined;
  children?: Snippet | undefined;
}

export interface MenuSubmenuTriggerState {
  open: boolean;
  disabled: boolean;
  highlighted: boolean;
}

export interface MenuSubmenuTriggerProps extends BaseUIComponentProps<
  'div',
  MenuSubmenuTriggerState
> {
  label?: string | undefined;
  disabled?: boolean | undefined;
  nativeButton?: boolean | undefined;
  openOnHover?: boolean | undefined;
  delay?: number | undefined;
  closeDelay?: number | undefined;
  children?: Snippet | undefined;
}

export interface MenuPortalProps extends BaseUIComponentProps<'div', Record<string, never>> {
  container?: PortalContainer | undefined;
  keepMounted?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface MenuBackdropState {
  open: boolean;
  transitionStatus: TransitionStatus;
}

export interface MenuBackdropProps extends BaseUIComponentProps<'div', MenuBackdropState> {
  children?: Snippet | undefined;
}

export interface MenuPositionerState {
  open: boolean;
  side: Side;
  align: Align;
  anchorHidden: boolean;
  nested: boolean;
  instant: MenuInstantType;
}

export interface MenuPositionerProps extends BaseUIComponentProps<'div', MenuPositionerState> {
  anchor?: AnchorProp;
  positionMethod?: 'absolute' | 'fixed' | undefined;
  side?: Side | undefined;
  align?: Align | undefined;
  sideOffset?: number | OffsetFunction | undefined;
  alignOffset?: number | OffsetFunction | undefined;
  collisionBoundary?: Boundary | undefined;
  collisionPadding?: Padding | undefined;
  collisionAvoidance?: CollisionAvoidance | undefined;
  sticky?: boolean | undefined;
  arrowPadding?: number | undefined;
  disableAnchorTracking?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface MenuPopupState {
  open: boolean;
  side: Side;
  align: Align;
  transitionStatus: TransitionStatus;
  nested: boolean;
  instant: MenuInstantType;
}

export interface MenuPopupProps extends BaseUIComponentProps<'div', MenuPopupState> {
  finalFocus?: ReturnFocusProp;
  children?: Snippet | undefined;
}

export interface MenuArrowState {
  open: boolean;
  side: Side;
  align: Align;
  uncentered: boolean;
}

export interface MenuArrowProps extends BaseUIComponentProps<'div', MenuArrowState> {
  children?: Snippet | undefined;
}

export interface MenuViewportState {
  activationDirection: string | undefined;
  transitioning: boolean;
  instant: MenuInstantType;
}

export interface MenuViewportProps extends BaseUIComponentProps<'div', MenuViewportState> {
  children?: Snippet | undefined;
}

export interface MenuItemState {
  disabled: boolean;
  highlighted: boolean;
}

export interface MenuItemProps extends BaseUIComponentProps<'div', MenuItemState> {
  label?: string | undefined;
  disabled?: boolean | undefined;
  closeOnClick?: boolean | undefined;
  nativeButton?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface MenuLinkItemProps extends BaseUIComponentProps<'a', MenuItemState> {
  label?: string | undefined;
  closeOnClick?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface MenuGroupProps extends BaseUIComponentProps<'div', Record<string, never>> {
  children?: Snippet | undefined;
}

export interface MenuGroupLabelProps extends BaseUIComponentProps<'div', Record<string, never>> {
  children?: Snippet | undefined;
}

export interface MenuCheckboxItemState {
  checked: boolean;
  disabled: boolean;
  highlighted: boolean;
}

export type MenuCheckboxItemChangeEventDetails = BaseUIChangeEventDetails<typeof REASONS.itemPress>;

export interface MenuCheckboxItemProps extends BaseUIComponentProps<'div', MenuCheckboxItemState> {
  label?: string | undefined;
  checked?: boolean | undefined;
  defaultChecked?: boolean | undefined;
  onCheckedChange?:
    | ((checked: boolean, eventDetails: MenuCheckboxItemChangeEventDetails) => void)
    | undefined;
  disabled?: boolean | undefined;
  closeOnClick?: boolean | undefined;
  nativeButton?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface MenuCheckboxItemIndicatorState {
  checked: boolean;
  disabled: boolean;
  highlighted: boolean;
  transitionStatus: TransitionStatus;
}

export interface MenuCheckboxItemIndicatorProps extends BaseUIComponentProps<
  'span',
  MenuCheckboxItemIndicatorState
> {
  keepMounted?: boolean | undefined;
  children?: Snippet | undefined;
}

export type MenuRadioGroupChangeEventDetails = BaseUIChangeEventDetails<typeof REASONS.itemPress>;

export interface MenuRadioGroupProps extends BaseUIComponentProps<'div', Record<string, never>> {
  value?: any;
  defaultValue?: any;
  onValueChange?:
    | ((value: any, eventDetails: MenuRadioGroupChangeEventDetails) => void)
    | undefined;
  disabled?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface MenuRadioItemState {
  checked: boolean;
  disabled: boolean;
  highlighted: boolean;
}

export interface MenuRadioItemProps extends BaseUIComponentProps<'div', MenuRadioItemState> {
  value: any;
  label?: string | undefined;
  disabled?: boolean | undefined;
  closeOnClick?: boolean | undefined;
  nativeButton?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface MenuRadioItemIndicatorState {
  checked: boolean;
  disabled: boolean;
  highlighted: boolean;
  transitionStatus: TransitionStatus;
}

export interface MenuRadioItemIndicatorProps extends BaseUIComponentProps<
  'span',
  MenuRadioItemIndicatorState
> {
  keepMounted?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface MenuFilterProviderProps<Item = any> {
  items?: readonly Item[] | undefined;
  value?: string | undefined;
  defaultValue?: string | undefined;
  onValueChange?: ((value: string) => void) | undefined;
  filter?: ((item: Item, query: string) => boolean) | undefined;
  itemToStringLabel?: ((item: Item) => string) | undefined;
  children?: Snippet | undefined;
}

export interface MenuInputProps extends Omit<
  BaseUIComponentProps<'input', Record<string, never>>,
  'value' | 'defaultValue'
> {}

export interface MenuListProps extends BaseUIComponentProps<'div', Record<string, never>> {
  children?: Snippet | undefined;
}

export interface MenuClearProps extends BaseUIComponentProps<'button', Record<string, never>> {
  nativeButton?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface MenuEmptyProps extends BaseUIComponentProps<'div', Record<string, never>> {
  children?: Snippet | undefined;
}
