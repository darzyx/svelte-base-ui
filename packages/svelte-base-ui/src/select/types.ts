import type { Snippet } from 'svelte';
import type { Padding } from '@floating-ui/dom';
import type {
  BaseUIChangeEventDetails,
  BaseUIHighlightEventDetails,
} from '../internals/createBaseUIEventDetails.js';
import type { TransitionStatus } from '../internals/createTransitionStatus.svelte.js';
import type { Group } from '../internals/resolveValueLabel.js';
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
import type { BaseUIComponentProps } from '../types/index.js';
import type { FieldRootState } from '../internals/field-root-context/index.js';

export type SelectRootChangeEventReason =
  | typeof REASONS.triggerPress
  | typeof REASONS.outsidePress
  | typeof REASONS.escapeKey
  | typeof REASONS.windowResize
  | typeof REASONS.itemPress
  | typeof REASONS.focusOut
  | typeof REASONS.listNavigation
  | typeof REASONS.cancelOpen
  | typeof REASONS.imperativeAction
  | typeof REASONS.none;

export type SelectRootChangeEventDetails = BaseUIChangeEventDetails<SelectRootChangeEventReason> & {
  preventUnmountOnClose: () => void;
};

export type SelectRootOpenChangeEventDetails = SelectRootChangeEventDetails;

export type SelectInstantType = 'click' | 'dismiss' | undefined;

export type SelectRootHighlightEventReason =
  | typeof REASONS.keyboard
  | typeof REASONS.pointer
  | typeof REASONS.none;

export type SelectRootHighlightEventDetails = BaseUIHighlightEventDetails<
  SelectRootHighlightEventReason,
  {
    /**
     * The index of the highlighted item among the rendered items, or `-1` when no item is
     * highlighted. In a filterable select, only the items that match the query are rendered.
     */
    index: number;
  }
>;

export type SelectFilterProviderChangeEventReason =
  | typeof REASONS.inputChange
  | typeof REASONS.inputClear
  | typeof REASONS.clearPress
  | typeof REASONS.popupClose
  | typeof REASONS.none;

export type SelectFilterProviderChangeEventDetails =
  BaseUIChangeEventDetails<SelectFilterProviderChangeEventReason> & {
    /**
     * When `reason` is `input-clear` in multiple mode, indicates whether an item press caused the
     * clear.
     */
    isItemPress?: boolean | undefined;
  };

export interface SelectFilterProviderState {}

export interface SelectFilterProviderOptions {
  filter?: ((text: string, query: string) => boolean) | null | undefined;
  autoHighlight?: boolean | 'always' | undefined;
  locale?: Intl.LocalesArgument | undefined;
  defaultValue?: string | undefined;
  value?: string | undefined;
  onValueChange?:
    | ((value: string, eventDetails: SelectFilterProviderChangeEventDetails) => void)
    | undefined;
}

export interface SelectFilterProviderProps extends SelectFilterProviderOptions {
  children?: Snippet | undefined;
}

export interface SelectInputState {
  highlighted: boolean;
}

export interface SelectInputProps extends Omit<
  BaseUIComponentProps<'input', SelectInputState>,
  'name' | 'form'
> {
  disabled?: boolean | undefined;
}

export interface SelectClearState {
  disabled: boolean;
}

export interface SelectClearProps extends BaseUIComponentProps<'button', SelectClearState> {
  disabled?: boolean | undefined;
  nativeButton?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface SelectEmptyState {}

export interface SelectEmptyProps extends BaseUIComponentProps<'div', SelectEmptyState> {
  children?: Snippet | undefined;
}

export type SelectItemsProp<_Value = any> =
  | Record<string, unknown>
  | ReadonlyArray<{ label: unknown; value: any }>
  | ReadonlyArray<Group<any>>
  | ReadonlyArray<any>;

type SelectInputValue<Value, Multiple extends boolean | undefined> = Multiple extends true
  ? readonly Value[]
  : Value;

type SelectOutputValue<Value, Multiple extends boolean | undefined> = Multiple extends true
  ? Value[]
  : Value;

export interface SelectRootProps<Value, Multiple extends boolean | undefined = false> {
  value?: SelectInputValue<Value, Multiple> | null | undefined;
  defaultValue?: SelectInputValue<Value, Multiple> | null | undefined;
  onValueChange?:
    | ((
        value: SelectOutputValue<Value, Multiple> | (Multiple extends true ? never : null),
        eventDetails: BaseUIChangeEventDetails<SelectRootChangeEventReason>,
      ) => void)
    | undefined;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?:
    ((open: boolean, eventDetails: SelectRootOpenChangeEventDetails) => void) | undefined;
  onOpenChangeComplete?: ((open: boolean) => void) | undefined;
  multiple?: Multiple | undefined;
  items?: SelectItemsProp | undefined;
  isItemEqualToValue?: ((itemValue: Value, value: Value) => boolean) | undefined;
  itemToStringLabel?: ((itemValue: Value) => string) | undefined;
  itemToStringValue?: ((itemValue: Value) => string) | undefined;
  name?: string | undefined;
  form?: string | undefined;
  autoComplete?: string | undefined;
  inputRef?: HTMLInputElement | null | undefined;
  id?: string | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  required?: boolean | undefined;
  modal?: boolean | undefined;
  highlightItemOnHover?: boolean | undefined;
  onItemHighlighted?:
    | ((itemValue: Value | undefined, eventDetails: SelectRootHighlightEventDetails) => void)
    | undefined;
  children?: Snippet | undefined;
}

export interface SelectLabelProps extends Omit<BaseUIComponentProps<'div', FieldRootState>, 'id'> {
  children?: Snippet | undefined;
}

export interface SelectTriggerState extends FieldRootState {
  open: boolean;
  disabled: boolean;
  readOnly: boolean;
  popupSide: Side | null;
  value: any;
  placeholder: boolean;
}

export interface SelectTriggerProps extends BaseUIComponentProps<'button', SelectTriggerState> {
  disabled?: boolean | undefined;
  nativeButton?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface SelectValueState {
  value: any;
  placeholder: boolean;
}

export interface SelectValueProps extends Omit<
  BaseUIComponentProps<'span', SelectValueState>,
  'children' | 'placeholder'
> {
  placeholder?: string | Snippet | undefined;
  children?: Snippet<[value: any]> | Snippet | undefined;
}

export interface SelectIconState {
  open: boolean;
}

export interface SelectIconProps extends BaseUIComponentProps<'span', SelectIconState> {
  children?: Snippet | undefined;
}

export interface SelectPortalProps extends BaseUIComponentProps<'div', Record<string, never>> {
  container?: PortalContainer | undefined;
  keepMounted?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface SelectBackdropState {
  open: boolean;
  transitionStatus: TransitionStatus;
}

export interface SelectBackdropProps extends BaseUIComponentProps<'div', SelectBackdropState> {
  children?: Snippet | undefined;
}

export interface SelectPositionerState {
  open: boolean;
  side: Side | 'none';
  align: Align;
  anchorHidden: boolean;
  instant: SelectInstantType;
}

export interface SelectPositionerProps extends BaseUIComponentProps<'div', SelectPositionerState> {
  anchor?: AnchorProp;
  positionMethod?: 'absolute' | 'fixed' | undefined;
  side?: Side | undefined;
  align?: Align | undefined;
  sideOffset?: number | OffsetFunction | undefined;
  alignOffset?: number | OffsetFunction | undefined;
  alignItemWithTrigger?: boolean | undefined;
  collisionBoundary?: Boundary | undefined;
  collisionPadding?: Padding | undefined;
  collisionAvoidance?: CollisionAvoidance | undefined;
  sticky?: boolean | undefined;
  arrowPadding?: number | undefined;
  disableAnchorTracking?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface SelectPopupState {
  open: boolean;
  side: Side | 'none';
  align: Align;
  transitionStatus: TransitionStatus;
  instant: SelectInstantType;
}

export interface SelectPopupProps extends BaseUIComponentProps<'div', SelectPopupState> {
  finalFocus?: ReturnFocusProp | undefined;
  children?: Snippet | undefined;
}

export interface SelectListProps extends BaseUIComponentProps<'div', Record<string, never>> {
  children?: Snippet | undefined;
}

export interface SelectItemState {
  selected: boolean;
  highlighted: boolean;
  disabled: boolean;
}

export interface SelectItemProps<Value = any> extends BaseUIComponentProps<'div', SelectItemState> {
  value?: Value;
  label?: string | undefined;
  disabled?: boolean | undefined;
  nativeButton?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface SelectItemTextProps extends BaseUIComponentProps<'div', Record<string, never>> {
  children?: Snippet | undefined;
}

export interface SelectItemIndicatorState {
  selected: boolean;
  highlighted: boolean;
  disabled: boolean;
  transitionStatus: TransitionStatus;
}

export interface SelectItemIndicatorProps extends BaseUIComponentProps<
  'span',
  SelectItemIndicatorState
> {
  keepMounted?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface SelectArrowState {
  open: boolean;
  side: Side | 'none';
  align: Align;
  uncentered: boolean;
}

export interface SelectArrowProps extends BaseUIComponentProps<'div', SelectArrowState> {
  children?: Snippet | undefined;
}

export interface SelectScrollArrowState {
  direction: 'up' | 'down';
  visible: boolean;
  side: Side | 'none';
  transitionStatus: TransitionStatus;
}

export interface SelectScrollArrowProps extends BaseUIComponentProps<
  'div',
  SelectScrollArrowState
> {
  keepMounted?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface SelectGroupProps extends BaseUIComponentProps<'div', Record<string, never>> {
  children?: Snippet | undefined;
}

export interface SelectGroupLabelProps extends BaseUIComponentProps<'div', Record<string, never>> {
  children?: Snippet | undefined;
}
