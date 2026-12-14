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
import type { PortalContainer } from '../floating/types.js';
import type { BaseUIComponentProps } from '../types/index.js';
import type { FieldRootState } from '../internals/field-root-context/index.js';
import type { ComboboxItemCollection } from './items/createItems.js';

export type ComboboxRootChangeEventReason =
  | typeof REASONS.triggerPress
  | typeof REASONS.inputPress
  | typeof REASONS.inputChange
  | typeof REASONS.inputClear
  | typeof REASONS.itemPress
  | typeof REASONS.chipRemovePress
  | typeof REASONS.outsidePress
  | typeof REASONS.escapeKey
  | typeof REASONS.focusOut
  | typeof REASONS.listNavigation
  | typeof REASONS.clearPress
  | typeof REASONS.cancelOpen
  | typeof REASONS.imperativeAction
  | typeof REASONS.none;

export interface ComboboxHighlightEventDetails {
  reason: 'keyboard' | 'pointer' | 'none';
  event: Event | undefined;
  index: number;
}

export type ComboboxRootChangeEventDetails =
  BaseUIChangeEventDetails<ComboboxRootChangeEventReason> & {
    preventUnmountOnClose: () => void;
  };

export type ComboboxItemsSource<Item = any> =
  | readonly Item[]
  | readonly { readonly items: readonly Item[]; [key: string]: any }[]
  | ComboboxItemCollection<Item, any>;

export interface ComboboxRootProps<Item = any, Multiple extends boolean = false> {
  items?: ComboboxItemsSource<Item> | undefined;
  filteredItems?: ComboboxItemsSource<Item> | undefined;
  filter?:
    | ((itemValue: Item, query: string, itemToString?: (item: Item) => string) => boolean)
    | null
    | undefined;
  value?: (Multiple extends true ? any[] : any) | undefined;
  defaultValue?: (Multiple extends true ? any[] : any) | undefined;
  onValueChange?:
    | ((
        value: Multiple extends true ? any[] : any,
        eventDetails: BaseUIChangeEventDetails<ComboboxRootChangeEventReason>,
      ) => void)
    | undefined;
  inputValue?: string | undefined;
  defaultInputValue?: string | undefined;
  onInputValueChange?:
    | ((
        inputValue: string,
        eventDetails: BaseUIChangeEventDetails<ComboboxRootChangeEventReason>,
      ) => void)
    | undefined;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?:
    | ((open: boolean, eventDetails: ComboboxRootChangeEventDetails) => void)
    | undefined;
  onOpenChangeComplete?: ((open: boolean) => void) | undefined;
  onItemHighlighted?:
    | ((itemValue: any, eventDetails: ComboboxHighlightEventDetails) => void)
    | undefined;
  multiple?: Multiple | undefined;
  /** Provides a hint to the browser for autofill on the hidden form input. */
  autoComplete?: string | undefined;
  isItemEqualToValue?: ((itemValue: any, value: any) => boolean) | undefined;
  itemToStringLabel?: ((itemValue: any) => string) | undefined;
  itemToStringValue?: ((itemValue: any) => string) | undefined;
  autoHighlight?: boolean | 'always' | undefined;
  keepHighlight?: boolean | undefined;
  highlightItemOnHover?: boolean | undefined;
  openOnInputClick?: boolean | undefined;
  /** Whether keyboard navigation loops around list boundaries. @default true */
  loopFocus?: boolean | undefined;
  inline?: boolean | undefined;
  grid?: boolean | undefined;
  virtualized?: boolean | undefined;
  locale?: Intl.LocalesArgument | undefined;
  form?: string | undefined;
  fillInputOnItemPress?: boolean | undefined;
  /** Internal mode flag used by Autocomplete to sync free-text string value with inputValue. */
  freeSolo?: boolean | undefined;
  /** Internal ARIA autocomplete mode passed by Autocomplete (`'list' | 'both' | 'inline' | 'none'`). */
  ariaAutoCompleteMode?: 'list' | 'both' | 'inline' | 'none' | undefined;
  name?: string | undefined;
  id?: string | undefined;
  inputRef?: HTMLInputElement | null | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  required?: boolean | undefined;
  modal?: boolean | undefined;
  limit?: number | undefined;
  children?: Snippet | undefined;
}

export interface ComboboxLabelProps extends BaseUIComponentProps<'div', FieldRootState> {
  children?: Snippet | undefined;
}

export interface ComboboxValueProps {
  placeholder?: string | Snippet | undefined;
  children?: Snippet<[value: any]> | Snippet | undefined;
}

export interface ComboboxInputState extends FieldRootState {
  open: boolean;
  disabled: boolean;
  readOnly: boolean;
  popupSide: Side | null;
  listEmpty: boolean;
}

export interface ComboboxInputProps extends Omit<
  BaseUIComponentProps<'input', ComboboxInputState>,
  'value' | 'defaultValue'
> {
  disabled?: boolean | undefined;
}

export interface ComboboxInputGroupProps extends BaseUIComponentProps<
  'div',
  Record<string, never>
> {
  children?: Snippet | undefined;
}

export interface ComboboxTriggerState extends FieldRootState {
  open: boolean;
  disabled: boolean;
  readOnly: boolean;
  popupSide: Side | null;
  listEmpty: boolean;
  placeholder: boolean;
}

export interface ComboboxTriggerProps extends BaseUIComponentProps<'button', ComboboxTriggerState> {
  disabled?: boolean | undefined;
  nativeButton?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface ComboboxIconState {
  open: boolean;
}

export interface ComboboxIconProps extends BaseUIComponentProps<'span', ComboboxIconState> {
  children?: Snippet | undefined;
}

export interface ComboboxClearState {
  disabled: boolean;
  visible: boolean;
  transitionStatus: TransitionStatus;
}

export interface ComboboxClearProps extends BaseUIComponentProps<'button', ComboboxClearState> {
  disabled?: boolean | undefined;
  keepMounted?: boolean | undefined;
  nativeButton?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface ComboboxListState {
  empty: boolean;
}

export interface ComboboxListProps<Item = any> extends Omit<
  BaseUIComponentProps<'div', ComboboxListState>,
  'children'
> {
  item?: Snippet<[item: Item, index: number]> | undefined;
  children?: Snippet | undefined;
}

export interface ComboboxStatusProps extends BaseUIComponentProps<'div', Record<string, never>> {
  children?: Snippet | undefined;
}

export interface ComboboxEmptyProps extends BaseUIComponentProps<'div', Record<string, never>> {
  children?: Snippet | undefined;
}

export interface ComboboxPortalProps extends BaseUIComponentProps<'div', Record<string, never>> {
  container?: PortalContainer | undefined;
  keepMounted?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface ComboboxBackdropState {
  open: boolean;
  transitionStatus: TransitionStatus;
}

export interface ComboboxBackdropProps extends BaseUIComponentProps<'div', ComboboxBackdropState> {
  children?: Snippet | undefined;
}

export interface ComboboxPositionerState {
  open: boolean;
  side: Side;
  align: Align;
  anchorHidden: boolean;
  empty: boolean;
}

export interface ComboboxPositionerProps extends BaseUIComponentProps<
  'div',
  ComboboxPositionerState
> {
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

export interface ComboboxPopupState {
  open: boolean;
  side: Side;
  align: Align;
  anchorHidden: boolean;
  transitionStatus: TransitionStatus;
  empty: boolean;
}

export interface ComboboxPopupProps extends BaseUIComponentProps<'div', ComboboxPopupState> {
  initialFocus?:
    | boolean
    | HTMLElement
    | null
    | { current: HTMLElement | null }
    | ((interactionType: string) => boolean | HTMLElement | null | undefined)
    | undefined;
  finalFocus?:
    | boolean
    | HTMLElement
    | null
    | { current: HTMLElement | null }
    | ((interactionType: string) => boolean | HTMLElement | null | undefined)
    | undefined;
  children?: Snippet | undefined;
}

export interface ComboboxArrowState {
  open: boolean;
  side: Side;
  align: Align;
  uncentered: boolean;
}

export interface ComboboxArrowProps extends BaseUIComponentProps<'div', ComboboxArrowState> {
  children?: Snippet | undefined;
}

export interface ComboboxGroupProps<Item = any> extends BaseUIComponentProps<
  'div',
  Record<string, never>
> {
  items?: readonly Item[] | undefined;
  children?: Snippet | undefined;
}

export interface ComboboxGroupLabelProps extends BaseUIComponentProps<
  'div',
  Record<string, never>
> {
  children?: Snippet | undefined;
}

export interface ComboboxItemState {
  selected: boolean;
  highlighted: boolean;
  disabled: boolean;
}

export interface ComboboxItemProps<Value = any> extends BaseUIComponentProps<
  'div',
  ComboboxItemState
> {
  value?: Value;
  index?: number | undefined;
  disabled?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface ComboboxItemIndicatorState {
  selected: boolean;
  highlighted: boolean;
  disabled: boolean;
  transitionStatus: TransitionStatus;
}

export interface ComboboxItemIndicatorProps extends BaseUIComponentProps<
  'span',
  ComboboxItemIndicatorState
> {
  keepMounted?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface ComboboxChipsProps extends BaseUIComponentProps<'div', Record<string, never>> {
  children?: Snippet | undefined;
}

export interface ComboboxChipState {
  disabled: boolean;
}

export interface ComboboxChipProps extends BaseUIComponentProps<'div', ComboboxChipState> {
  value?: any;
  children?: Snippet | undefined;
}

export interface ComboboxChipRemoveProps extends BaseUIComponentProps<
  'button',
  Record<string, never>
> {
  disabled?: boolean | undefined;
  nativeButton?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface ComboboxRowProps extends BaseUIComponentProps<'div', Record<string, never>> {
  children?: Snippet | undefined;
}

export interface ComboboxCollectionProps<Item = any> {
  item?: Snippet<[item: Item, index: number]> | undefined;
  children?: Snippet<[item: Item, index: number]> | undefined;
}
