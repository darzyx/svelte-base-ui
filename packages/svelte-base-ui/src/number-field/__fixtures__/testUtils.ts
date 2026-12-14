import { fireEvent } from '@testing-library/svelte';
import type { FieldErrorMatch, FieldRootProps } from '../../field/types.js';
import type { FormProps } from '../../form/types.js';
import type {
  NumberFieldButtonProps,
  NumberFieldInputProps,
  NumberFieldRootProps,
  NumberFieldScrubAreaCursorProps,
  NumberFieldScrubAreaProps,
} from '../types.js';

export interface NumberFieldErrorDef {
  match?: FieldErrorMatch | undefined;
  text?: string | undefined;
  testId?: string | undefined;
}

export interface NumberFieldTestHostProps {
  mounted?: boolean | undefined;
  rootMounted?: boolean | undefined;
  rootProps?: Omit<NumberFieldRootProps, 'children'> | undefined;
  valueMode?: 'uncontrolled' | 'controlled-self' | 'controlled-prop' | undefined;
  initialValue?: number | null | undefined;
  controlledValue?: number | null | undefined;
  externalButtonValue?: number | null | undefined;
  externalButtonLabel?: string | undefined;
  externalButtonInsideRoot?: boolean | undefined;
  withGroup?: boolean | undefined;
  withInput?: boolean | undefined;
  withIncrement?: boolean | undefined;
  withDecrement?: boolean | undefined;
  withScrubArea?: boolean | undefined;
  scrubAreaMounted?: boolean | undefined;
  withScrubAreaCursor?: boolean | undefined;
  secondScrubArea?: boolean | undefined;
  scrubAreaLabel?: string | undefined;
  onScrubAreaLabelClick?: ((event: MouseEvent) => void) | undefined;
  inputProps?: NumberFieldInputProps | undefined;
  incrementProps?: Omit<NumberFieldButtonProps, 'children'> | undefined;
  decrementProps?: Omit<NumberFieldButtonProps, 'children'> | undefined;
  scrubAreaProps?: Omit<NumberFieldScrubAreaProps, 'children'> | undefined;
  scrubArea2Props?: Omit<NumberFieldScrubAreaProps, 'children'> | undefined;
  scrubAreaCursorProps?: Omit<NumberFieldScrubAreaCursorProps, 'children'> | undefined;
  scrubAreaCursor2Props?: Omit<NumberFieldScrubAreaCursorProps, 'children'> | undefined;
  stopAncestorPointerUp?: boolean | undefined;
  withField?: boolean | undefined;
  fieldProps?: Omit<FieldRootProps, 'children'> | undefined;
  fieldLabel?: boolean | undefined;
  fieldLabelTestId?: string | undefined;
  fieldDescription?: boolean | undefined;
  fieldDescriptionTestId?: string | undefined;
  fieldErrors?: NumberFieldErrorDef[] | undefined;
  withForm?: boolean | undefined;
  formProps?: Omit<FormProps, 'children'> | undefined;
  formServerErrorOnSubmit?: Record<string, string> | undefined;
  withNativeForm?: boolean | undefined;
  onNativeFormSubmit?: ((event: SubmitEvent) => void) | undefined;
  nativeFormTestId?: string | undefined;
  externalFormId?: string | undefined;
  withSubmitButton?: boolean | undefined;
  submitLabel?: string | undefined;
  submitTestId?: string | undefined;
  renderCursorOutsideScrubArea?: boolean | undefined;
}

/**
 * Dispatches a `paste` event carrying `value` as `text/plain`. `fireEvent.paste` can't be used
 * because Testing Library rebuilds `clipboardData` as an empty object in some environments.
 */
export function pasteText(target: HTMLElement, value: string): void {
  const pasteEvent = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(pasteEvent, 'clipboardData', {
    value: {
      getData: (type: string) => (type === 'text/plain' ? value : ''),
    },
  });

  fireEvent(target, pasteEvent);
}

export function pasteWithError(target: HTMLElement, error: Error): Event {
  const pasteEvent = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(pasteEvent, 'clipboardData', {
    value: {
      getData() {
        throw error;
      },
    },
  });

  fireEvent(target, pasteEvent);
  return pasteEvent;
}
