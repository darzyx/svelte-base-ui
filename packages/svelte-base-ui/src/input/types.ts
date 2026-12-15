import type {
  FieldControlChangeEventDetails,
  FieldControlChangeEventReason,
  FieldControlProps,
  FieldControlState,
} from '../field/types.js';

export type InputProps<El extends HTMLElement = HTMLElement> = FieldControlProps<El>;
export type InputState = FieldControlState;
export type InputChangeEventReason = FieldControlChangeEventReason;
export type InputChangeEventDetails = FieldControlChangeEventDetails;
