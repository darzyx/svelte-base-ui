<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import { expectType } from '../../test/expectType.js';
  import { OTPField, type OTPFieldRootProps } from '../index.js';
  import { REASONS } from '../../internals/reasons.js';

  type OTPFieldChangeHandler = NonNullable<OTPFieldRootProps['onValueChange']>;
  type OTPFieldChangeDetails = Parameters<OTPFieldChangeHandler>[1];
  type OTPFieldInvalidHandler = NonNullable<OTPFieldRootProps['onValueInvalid']>;
  type OTPFieldInvalidDetails = Parameters<OTPFieldInvalidHandler>[1];
  type OTPFieldCompleteHandler = NonNullable<OTPFieldRootProps['onValueComplete']>;
  type OTPFieldCompleteDetails = Parameters<OTPFieldCompleteHandler>[1];

  function assertOTPFieldChange(details: OTPFieldChangeDetails) {
    if (details.reason === REASONS.inputPaste) {
      const event: ClipboardEvent = details.event;
      void event;
    }

    if (details.reason === REASONS.keyboard) {
      const event: KeyboardEvent = details.event;
      void event;
    }

    if (details.reason === REASONS.inputChange) {
      const event: InputEvent | Event = details.event;
      void event;
    }

    if (details.reason === REASONS.inputClear) {
      const event: InputEvent | FocusEvent | Event = details.event;
      void event;
      // @ts-expect-error keyboard events are not emitted for input-clear
      const keyboardEvent: KeyboardEvent = details.event;
      void keyboardEvent;
    }
  }

  const handleOTPFieldChange: OTPFieldChangeHandler = (value, details) => {
    expectType<string, typeof value>(value);
    assertOTPFieldChange(details);
  };

  function assertOTPFieldInvalid(details: OTPFieldInvalidDetails) {
    if (details.reason === REASONS.inputPaste) {
      const event: ClipboardEvent = details.event;
      void event;
    }

    if (details.reason === REASONS.inputChange) {
      const event: InputEvent | Event = details.event;
      void event;
    }
  }

  const handleOTPFieldInvalid: OTPFieldInvalidHandler = (value, details) => {
    expectType<string, typeof value>(value);
    assertOTPFieldInvalid(details);
  };

  function assertOTPFieldComplete(details: OTPFieldCompleteDetails) {
    if (details.reason === REASONS.inputPaste) {
      const event: ClipboardEvent = details.event;
      void event;
    }

    if (details.reason === REASONS.inputChange) {
      const event: InputEvent | Event = details.event;
      void event;
    }
  }

  const handleOTPFieldComplete: OTPFieldCompleteHandler = (value, details) => {
    expectType<string, typeof value>(value);
    assertOTPFieldComplete(details);
  };

  // @ts-expect-error - length is required
  const requiresLength: ComponentProps<typeof OTPField.Root> = {};
  void requiresLength;

  const removedSanitizeValue: ComponentProps<typeof OTPField.Root> = {
    length: 6,
    validationType: 'alphanumeric',
    // @ts-expect-error - sanitizeValue was renamed to normalizeValue
    sanitizeValue: (value: string) => value,
  };
  void removedSanitizeValue;
</script>

<OTPField.Root
  length={6}
  form="verification-form"
  mask
  validationType="alphanumeric"
  normalizeValue={(value) => value.toUpperCase()}
  onValueChange={handleOTPFieldChange}
  onValueInvalid={handleOTPFieldInvalid}
  onValueComplete={handleOTPFieldComplete}
/>

<OTPField.Root length={6} validationType="none" inputMode="numeric" />

<OTPField.Root length={6} validationType="numeric" inputMode="tel" />

<OTPField.Root length={6} validationType="alphanumeric" normalizeValue={(value) => value} />
