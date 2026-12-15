import type {
  BaseUIChangeEventDetails,
  BaseUIComponentProps,
  Orientation,
} from '../types/index.js';
import type { REASONS } from '../internals/reasons.js';
import type { TransitionStatus } from '../internals/stateAttributesMapping.js';

export type TabsRootOrientation = Orientation;
export type TabsTabValue = any;
export type TabsTabActivationDirection = 'left' | 'right' | 'up' | 'down' | 'none';

export interface TabsTabPosition {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface TabsTabSize {
  width: number;
  height: number;
}

export interface TabsTabMetadata {
  disabled: boolean;
  id: string | undefined;
  value: TabsTabValue;
}

export type TabsRootChangeEventReason =
  typeof REASONS.none | typeof REASONS.disabled | typeof REASONS.missing | typeof REASONS.initial;

export type TabsRootChangeEventDetails = BaseUIChangeEventDetails<
  TabsRootChangeEventReason,
  { activationDirection: TabsTabActivationDirection }
>;

export interface TabsRootState {
  orientation: TabsRootOrientation;
  tabActivationDirection: TabsTabActivationDirection;
}

export interface TabsRootProps extends BaseUIComponentProps<'div', TabsRootState, HTMLDivElement> {
  value?: TabsTabValue | undefined;
  defaultValue?: TabsTabValue | undefined;
  orientation?: TabsRootOrientation | undefined;
  onValueChange?:
    ((value: TabsTabValue, eventDetails: TabsRootChangeEventDetails) => void) | undefined;
}

export type TabsListState = TabsRootState;

export interface TabsListProps extends BaseUIComponentProps<'div', TabsListState, HTMLDivElement> {
  activateOnFocus?: boolean | undefined;
  loopFocus?: boolean | undefined;
}

export interface TabsTabState {
  disabled: boolean;
  active: boolean;
  orientation: TabsRootOrientation;
  tabActivationDirection: TabsTabActivationDirection;
}

export interface TabsTabProps extends Omit<
  BaseUIComponentProps<'button', TabsTabState, HTMLElement>,
  'value'
> {
  value: TabsTabValue;
  disabled?: boolean | undefined;
  nativeButton?: boolean | undefined;
}

export interface TabsIndicatorState extends TabsRootState {
  activeTabPosition: TabsTabPosition | null;
  activeTabSize: TabsTabSize | null;
}

export interface TabsIndicatorProps extends BaseUIComponentProps<
  'span',
  TabsIndicatorState,
  HTMLSpanElement
> {
  renderBeforeHydration?: boolean | undefined;
}

export interface TabsPanelState extends TabsRootState {
  hidden: boolean;
  transitionStatus: TransitionStatus;
}

export interface TabsPanelProps extends Omit<
  BaseUIComponentProps<'div', TabsPanelState, HTMLDivElement>,
  'value'
> {
  value: TabsTabValue;
  keepMounted?: boolean | undefined;
}
