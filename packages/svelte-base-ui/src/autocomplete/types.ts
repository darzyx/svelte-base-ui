import type { Snippet } from 'svelte';
import type { BaseUIChangeEventDetails } from '../internals/createBaseUIEventDetails.js';
import type {
  ComboboxArrowProps,
  ComboboxArrowState,
  ComboboxBackdropProps,
  ComboboxBackdropState,
  ComboboxClearProps,
  ComboboxClearState,
  ComboboxCollectionProps,
  ComboboxEmptyProps,
  ComboboxGroupLabelProps,
  ComboboxGroupProps,
  ComboboxHighlightEventDetails,
  ComboboxIconProps,
  ComboboxIconState,
  ComboboxInputGroupProps,
  ComboboxInputProps,
  ComboboxInputState,
  ComboboxItemProps,
  ComboboxItemState,
  ComboboxListProps,
  ComboboxListState,
  ComboboxPopupProps,
  ComboboxPopupState,
  ComboboxPortalProps,
  ComboboxPositionerProps,
  ComboboxPositionerState,
  ComboboxRootChangeEventDetails,
  ComboboxRootChangeEventReason,
  ComboboxRowProps,
  ComboboxStatusProps,
  ComboboxTriggerProps,
  ComboboxTriggerState,
} from '../combobox/types.js';

export type AutocompleteRootChangeEventReason = ComboboxRootChangeEventReason;
export type AutocompleteRootChangeEventDetails = ComboboxRootChangeEventDetails;
export type AutocompleteHighlightEventDetails = ComboboxHighlightEventDetails;

export type AutocompleteLeafItem<Items> = Items extends readonly {
  readonly items: readonly (infer Leaf)[];
}[]
  ? Leaf
  : Items extends readonly (infer Leaf)[]
    ? Leaf
    : Items;

export type AutocompleteItemsSource<Item = any> =
  | readonly { readonly items: readonly Item[] }[]
  | readonly Item[];

export interface AutocompleteRootProps<Item = any, Items extends readonly any[] = AutocompleteItemsSource<Item>> {
  items?: Items | undefined;
  filteredItems?: AutocompleteItemsSource<Item> | undefined;
  filter?:
    | ((itemValue: Item, query: string, itemToString?: (item: Item) => string) => boolean)
    | null
    | undefined;
  value?: string | undefined;
  defaultValue?: string | undefined;
  onValueChange?:
    | ((
        value: string,
        eventDetails: BaseUIChangeEventDetails<AutocompleteRootChangeEventReason>,
      ) => void)
    | undefined;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?:
    | ((open: boolean, eventDetails: AutocompleteRootChangeEventDetails) => void)
    | undefined;
  onOpenChangeComplete?: ((open: boolean) => void) | undefined;
  onItemHighlighted?:
    | ((itemValue: Item | undefined, eventDetails: AutocompleteHighlightEventDetails) => void)
    | undefined;
  itemToStringValue?: ((itemValue: Item) => string) | undefined;
  autoHighlight?: boolean | 'always' | undefined;
  keepHighlight?: boolean | undefined;
  highlightItemOnHover?: boolean | undefined;
  openOnInputClick?: boolean | undefined;
  /** Whether keyboard navigation loops around list boundaries. @default true */
  loopFocus?: boolean | undefined;
  /**
   * Controls how autocomplete filters and completes suggestions:
   * - `'list'`: filters the popup list as you type (default).
   * - `'both'`: filters the popup list and updates input inline.
   * - `'inline'`: keeps all items unfiltered while completing inline.
   * - `'none'`: keeps all items unfiltered without inline completion.
   * @default 'list'
   */
  mode?: 'list' | 'both' | 'inline' | 'none' | undefined;
  inline?: boolean | undefined;
  grid?: boolean | undefined;
  virtualized?: boolean | undefined;
  locale?: Intl.LocalesArgument | undefined;
  form?: string | undefined;
  submitOnItemClick?: boolean | undefined;
  name?: string | undefined;
  id?: string | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  required?: boolean | undefined;
  modal?: boolean | undefined;
  limit?: number | undefined;
  children?: Snippet | undefined;
}

export interface AutocompleteValueProps {
  children?: Snippet<[value: string]> | Snippet | undefined;
}

export type AutocompleteInputProps = ComboboxInputProps;
export type AutocompleteInputState = ComboboxInputState;
export type AutocompleteInputGroupProps = ComboboxInputGroupProps;
export type AutocompleteTriggerProps = ComboboxTriggerProps;
export type AutocompleteTriggerState = ComboboxTriggerState;
export type AutocompleteIconProps = ComboboxIconProps;
export type AutocompleteIconState = ComboboxIconState;
export type AutocompleteClearProps = ComboboxClearProps;
export type AutocompleteClearState = ComboboxClearState;
export type AutocompleteListProps<Item = any> = ComboboxListProps<Item>;
export type AutocompleteListState = ComboboxListState;
export type AutocompleteStatusProps = ComboboxStatusProps;
export type AutocompleteEmptyProps = ComboboxEmptyProps;
export type AutocompletePortalProps = ComboboxPortalProps;
export type AutocompleteBackdropProps = ComboboxBackdropProps;
export type AutocompleteBackdropState = ComboboxBackdropState;
export type AutocompletePositionerProps = ComboboxPositionerProps;
export type AutocompletePositionerState = ComboboxPositionerState;
export type AutocompletePopupProps = ComboboxPopupProps;
export type AutocompletePopupState = ComboboxPopupState;
export type AutocompleteArrowProps = ComboboxArrowProps;
export type AutocompleteArrowState = ComboboxArrowState;
export type AutocompleteGroupProps<Item = any> = ComboboxGroupProps<Item>;
export type AutocompleteGroupLabelProps = ComboboxGroupLabelProps;
export type AutocompleteItemProps<Value = any> = ComboboxItemProps<Value>;
export type AutocompleteItemState = ComboboxItemState;
export type AutocompleteRowProps = ComboboxRowProps;
export type AutocompleteCollectionProps<Item = any> = ComboboxCollectionProps<Item>;
