import type {
  BaseUIChangeEventDetails,
  BaseUIComponentProps,
  Orientation,
} from '../types/index.js';
import type { REASONS } from '../internals/reasons.js';
import type { TransitionStatus } from '../internals/stateAttributesMapping.js';

export type AccordionValue<Value = any> = Value[];

export type AccordionRootChangeEventReason = typeof REASONS.triggerPress | typeof REASONS.none;
export type AccordionRootChangeEventDetails =
  BaseUIChangeEventDetails<AccordionRootChangeEventReason>;

export interface AccordionRootState<Value = any> {
  value: AccordionValue<Value>;
  disabled: boolean;
  orientation: Orientation;
}

export interface AccordionRootProps<Value = any> extends BaseUIComponentProps<
  'div',
  AccordionRootState<Value>,
  HTMLDivElement
> {
  value?: AccordionValue<Value> | undefined;
  defaultValue?: AccordionValue<Value> | undefined;
  disabled?: boolean | undefined;
  hiddenUntilFound?: boolean | undefined;
  keepMounted?: boolean | undefined;
  loopFocus?: boolean | undefined;
  onValueChange?:
    | ((value: AccordionValue<Value>, eventDetails: AccordionRootChangeEventDetails) => void)
    | undefined;
  multiple?: boolean | undefined;
  orientation?: Orientation | undefined;
}

export type AccordionItemChangeEventReason = AccordionRootChangeEventReason;
export type AccordionItemChangeEventDetails = AccordionRootChangeEventDetails;

export interface AccordionItemState extends AccordionRootState {
  hidden: boolean;
  index: number;
  open: boolean;
}

export interface AccordionItemProps extends BaseUIComponentProps<
  'div',
  AccordionItemState,
  HTMLDivElement
> {
  value?: any;
  disabled?: boolean | undefined;
  onOpenChange?:
    ((open: boolean, eventDetails: AccordionItemChangeEventDetails) => void) | undefined;
}

export type AccordionHeaderState = AccordionItemState;
export interface AccordionHeaderProps extends BaseUIComponentProps<
  'h3',
  AccordionHeaderState,
  HTMLHeadingElement
> {}

export type AccordionTriggerState = AccordionItemState;
export interface AccordionTriggerProps extends BaseUIComponentProps<
  'button',
  AccordionTriggerState,
  HTMLElement
> {
  disabled?: boolean | undefined;
  nativeButton?: boolean | undefined;
}

export interface AccordionPanelState extends AccordionItemState {
  transitionStatus: TransitionStatus;
}

export interface AccordionPanelProps extends BaseUIComponentProps<
  'div',
  AccordionPanelState,
  HTMLDivElement
> {
  hiddenUntilFound?: boolean | undefined;
  keepMounted?: boolean | undefined;
}
