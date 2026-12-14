import { createContext } from 'svelte';
import type { Side, Alignment } from '@floating-ui/dom';
import type { BaseUIChangeEventDetails } from '../../types/index.js';
import type { REASONS } from '../../internals/reasons.js';
import type { TransitionStatus } from '../../internals/stateAttributesMapping.js';

export type PopoverRootChangeEventReason =
  | typeof REASONS.triggerHover
  | typeof REASONS.triggerFocus
  | typeof REASONS.triggerPress
  | typeof REASONS.outsidePress
  | typeof REASONS.escapeKey
  | typeof REASONS.closePress
  | typeof REASONS.focusOut
  | typeof REASONS.imperativeAction
  | typeof REASONS.none;

export type PopoverRootChangeEventDetails =
  BaseUIChangeEventDetails<PopoverRootChangeEventReason>;

export interface PopoverPositionerState {
  open: boolean;
  side: Side;
  align: Alignment | 'center';
  anchorHidden: boolean;
}

export interface PopoverRootContextValue {
  readonly open: boolean;
  readonly mounted: boolean;
  readonly transitionStatus: TransitionStatus;
  readonly modal: boolean | 'trap-focus';
  readonly popupId: string;
  readonly titleId: string | undefined;
  readonly descriptionId: string | undefined;
  readonly triggerElement: HTMLElement | null;
  readonly positionerElement: HTMLElement | null;
  readonly popupElement: HTMLElement | null;
  readonly arrowElement: HTMLElement | null;
  readonly side: Side;
  readonly align: Alignment | 'center';
  readonly anchorHidden: boolean;
  readonly arrowX: number | undefined;
  readonly arrowY: number | undefined;
  readonly arrowUncentered: boolean;
  readonly hasNestedOpenChild: boolean;
  setOpen: (
    nextOpen: boolean,
    eventDetails: PopoverRootChangeEventDetails,
  ) => void;
  forceUnmount: () => void;
  setTriggerElement: (el: HTMLElement | null) => void;
  setPositionerElement: (el: HTMLElement | null) => void;
  setPopupElement: (el: HTMLElement | null) => void;
  setArrowElement: (el: HTMLElement | null) => void;
  setTitleId: (id: string | undefined) => void;
  setDescriptionId: (id: string | undefined) => void;
  setPlacementState: (next: {
    side: Side;
    align: Alignment | 'center';
    anchorHidden: boolean;
    arrowX: number | undefined;
    arrowY: number | undefined;
    arrowUncentered: boolean;
  }) => void;
  registerNestedOpen: (open: boolean) => () => void;
}

const [getPopoverRootInternal, setPopoverRootInternal] =
  createContext<PopoverRootContextValue>();

export function setPopoverRootContext(value: PopoverRootContextValue): void {
  setPopoverRootInternal(value);
}

export function usePopoverRootContext(optional: true): PopoverRootContextValue | undefined;
export function usePopoverRootContext(optional?: false): PopoverRootContextValue;
export function usePopoverRootContext(
  optional: boolean = false,
): PopoverRootContextValue | undefined {
  try {
    const ctx = getPopoverRootInternal();
    if (!ctx && !optional) {
      throw new Error('Base UI: Popover parts must be rendered within Popover.Root.');
    }
    return ctx;
  } catch {
    if (optional) {
      return undefined;
    }
    throw new Error('Base UI: Popover parts must be rendered within Popover.Root.');
  }
}
