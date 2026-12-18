import type { Snippet } from 'svelte';
import type {
  BaseUIChangeEventDetails,
  BaseUIComponentProps,
  BaseUIGenericEventDetails,
} from '../types/index.js';
import type { REASONS } from '../internals/reasons.js';
import type { TransitionStatus } from '../internals/createTransitionStatus.svelte.js';

export type ListboxInputValue<Value, Multiple extends boolean | 'opt-in' | undefined> =
  Multiple extends true | 'opt-in' ? readonly Value[] : Value;

export type ListboxOutputValue<Value, Multiple extends boolean | 'opt-in' | undefined> =
  Multiple extends true | 'opt-in' ? Value[] : Value;

export type ListboxItemValue<Value, Multiple> = Multiple extends true | 'opt-in'
  ? Value
  : Value | null;

export type ListboxRootChangeEventReason = typeof REASONS.itemPress | typeof REASONS.listNavigation;

export type ListboxRootChangeEventDetails = BaseUIChangeEventDetails<ListboxRootChangeEventReason>;

export type ListboxRootHighlightEventReason = typeof REASONS.keyboard | typeof REASONS.none;

export type ListboxRootHighlightEventDetails = BaseUIGenericEventDetails<
  ListboxRootHighlightEventReason,
  {
    /**
     * The index of the highlighted item in the list, or `-1` when no item is highlighted.
     */
    index: number;
  }
>;

export interface ListboxRootState {}

export interface ListboxRootProps<
  Value = any,
  Multiple extends boolean | 'opt-in' | undefined = false,
> {
  children?: Snippet | undefined;
  /**
   * Whether the component should ignore user interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Whether multiple items can be selected, and how selecting an item affects the current selection.
   * Space and Enter act like a click. During typeahead, Space continues the search.
   * - `false`: only one item can be selected.
   * - `true`: each item is toggled independently.
   * - `'opt-in'`: clicking or tapping an item replaces the selection. Hold a modifier key
   *   to select more than one item.
   * @default false
   */
  multiple?: Multiple | undefined;
  /**
   * Whether moving focus with the arrow keys, Home, End, or typeahead selects the focused item.
   * Moving focus to a disabled item clears the selection.
   * In both multiple selection modes, moving to an enabled item replaces other enabled selections.
   * @default false
   */
  activateOnFocus?: boolean | undefined;
  /**
   * The orientation of the listbox for keyboard navigation.
   * @default 'vertical'
   */
  orientation?: 'vertical' | 'horizontal' | undefined;
  /**
   * The uncontrolled value of the listbox when it's initially rendered.
   *
   * To render a controlled listbox, use the `value` prop instead.
   */
  defaultValue?: ListboxInputValue<Value, Multiple> | null | undefined;
  /**
   * The value of the listbox. Use when controlled or with `bind:value`.
   */
  value?: ListboxInputValue<Value, Multiple> | null | undefined;
  /**
   * Event handler called when the value of the listbox changes.
   */
  onValueChange?:
    | ((
        value:
          | ListboxOutputValue<Value, Multiple>
          | (Multiple extends true | 'opt-in' ? never : null),
        eventDetails: ListboxRootChangeEventDetails,
      ) => void)
    | undefined;
  /**
   * Callback fired when an item is highlighted or unhighlighted.
   * Receives the highlighted item's value, which can be `null` in single selection mode,
   * or `undefined` if no item is highlighted. The event details describe why the highlight changed.
   * The `reason` can be:
   * - `'keyboard'`: the highlight changed due to keyboard navigation or typeahead.
   * - `'none'`: the highlight changed for another reason, such as an item receiving or losing focus.
   *
   * `eventDetails.index` is `-1` when no item is highlighted.
   */
  onItemHighlighted?:
    | ((
        highlightedValue: ListboxItemValue<Value, Multiple> | undefined,
        eventDetails: ListboxRootHighlightEventDetails,
      ) => void)
    | undefined;
}

export interface ListboxLabelState {}
export type ListboxLabelProps = Omit<
  BaseUIComponentProps<'div', ListboxLabelState, HTMLDivElement>,
  'id'
>;

export interface ListboxListState {
  /**
   * Whether the listbox is disabled.
   */
  disabled: boolean;
  /**
   * The orientation of the listbox.
   */
  orientation: 'vertical' | 'horizontal';
}

export interface ListboxListProps extends BaseUIComponentProps<
  'div',
  ListboxListState,
  HTMLDivElement
> {}

export interface ListboxGroupState {}
export interface ListboxGroupProps extends BaseUIComponentProps<
  'div',
  ListboxGroupState,
  HTMLDivElement
> {}

export interface ListboxGroupLabelState {}
export interface ListboxGroupLabelProps extends BaseUIComponentProps<
  'div',
  ListboxGroupLabelState,
  HTMLDivElement
> {}

export interface ListboxItemState {
  /**
   * Whether the item should ignore user interaction.
   */
  disabled: boolean;
  /**
   * Whether the item is selected.
   */
  selected: boolean;
  /**
   * Whether the item is highlighted.
   */
  highlighted: boolean;
}

export interface ListboxItemProps extends Omit<
  BaseUIComponentProps<'div', ListboxItemState, HTMLElement>,
  'id'
> {
  /**
   * Whether the component renders a native `<button>` element when replacing it via the `render`
   * snippet. Set to `true` if the rendered element is a native `<button>`.
   * @default false
   */
  nativeButton?: boolean | undefined;
  /**
   * A unique value that identifies this listbox item.
   * Keep the value stable across renders. For objects, reuse the same reference or pass a unique ID.
   */
  value: any;
  /**
   * Whether the component should ignore user interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Specifies the text label to use when the item is matched during keyboard text navigation.
   *
   * Defaults to the item text content if not provided.
   */
  label?: string | undefined;
}

export interface ListboxItemIndicatorState {
  /**
   * Whether the item is selected.
   */
  selected: boolean;
  /**
   * The transition status of the component.
   */
  transitionStatus: TransitionStatus;
}

export interface ListboxItemIndicatorProps extends BaseUIComponentProps<
  'span',
  ListboxItemIndicatorState,
  HTMLSpanElement
> {
  /**
   * Whether to keep the HTML element in the DOM when the item is not selected.
   * @default false
   */
  keepMounted?: boolean | undefined;
}
