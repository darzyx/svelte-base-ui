import type {
  PasswordFieldInputProps,
  PasswordFieldRootProps,
  PasswordFieldToggleProps,
} from '../types.js';
import { REASONS } from '../../internals/reasons.js';

type PasswordFieldRevealedChangeHandler = NonNullable<
  PasswordFieldRootProps['onRevealedChange']
>;

const handleRevealedChange: PasswordFieldRevealedChangeHandler = (_revealed, details) => {
  if (details.reason === REASONS.formSubmit) {
    const event: SubmitEvent = details.event;
    void event.submitter;
  }

  if (details.reason === REASONS.formReset) {
    // @ts-expect-error a reset is not a submit event
    const event: SubmitEvent = details.event;
    void event;
  }
};

void handleRevealedChange;

// Verify `type` and `disabled` are omitted from PasswordFieldInputProps
const invalidInputProps: PasswordFieldInputProps = {
  // @ts-expect-error `type` follows the visibility
  type: 'email',
};
void invalidInputProps;

const invalidInputDisabledProps: PasswordFieldInputProps = {
  // @ts-expect-error `disabled` is owned by PasswordField.Root
  disabled: true,
};
void invalidInputDisabledProps;

// Verify `type` is omitted from PasswordFieldToggleProps
const invalidToggleProps: PasswordFieldToggleProps = {
  // @ts-expect-error `type` is not part of the props
  type: 'submit',
};
void invalidToggleProps;
