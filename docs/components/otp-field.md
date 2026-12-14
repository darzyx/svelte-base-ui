# OTP Field

A one-time passcode input composed of individual character slots with keyboard navigation, paste distribution, Safari IME buffering, validation modes, and form integration.

## Import

```ts
import { OTPField } from 'svelte-base-ui/otp-field';
```

## Anatomy

```svelte
<OTPField.Root length={6} onValueComplete={(code) => console.log(code)}>
  <OTPField.Input />
  <OTPField.Input />
  <OTPField.Input />
  <OTPField.Separator />
  <OTPField.Input />
  <OTPField.Input />
  <OTPField.Input />
</OTPField.Root>
```

## Key Features

- Supports `validationType`: `'numeric' | 'alpha' | 'alphanumeric' | 'none'` plus custom `normalizeValue`.
- Multi-character paste distribution, `Backspace`/`Delete` shifting, Arrow/Home/End navigation (RTL-aware), `mask`, and `autoSubmit`.
- Integrates with `Field.Root` and `Form` via a hidden validation `<input>`.
