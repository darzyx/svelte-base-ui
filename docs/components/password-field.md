# Password Field

A password input with an accessible visibility toggle that manages masking, autocomplete, form reset/submission, and Field integration.

## Usage

```svelte
<script lang="ts">
  import { PasswordField } from 'svelte-base-ui/password-field';

  let value = $state('');
  let revealed = $state(false);
</script>

<PasswordField.Root bind:revealed>
  <PasswordField.Group>
    <PasswordField.Input bind:value placeholder="Enter password" />
    <PasswordField.Toggle aria-label={revealed ? 'Hide password' : 'Show password'}>
      <PasswordField.ToggleIndicator match="off">Show</PasswordField.ToggleIndicator>
      <PasswordField.ToggleIndicator match="on">Hide</PasswordField.ToggleIndicator>
    </PasswordField.Toggle>
  </PasswordField.Group>
</PasswordField.Root>
```

## Parts

- `PasswordField.Root`: Manages visibility state (`revealed` / `defaultRevealed` / `onRevealedChange`) and coordinates `Input` and `Toggle`.
- `PasswordField.Group`: Optional grouping wrapper sharing `data-revealed` and `data-disabled` state attributes.
- `PasswordField.Input`: Masked `<input>` with automatic `autocomplete="current-password"` / `"off"` switching, native browser reveal button suppression, and full `Field` integration.
- `PasswordField.Toggle`: Native `<button>` (supports `nativeButton`) toggling visibility while preserving focus and text selection on pointer press.
- `PasswordField.ToggleIndicator`: Renders an indicator matched to visibility (`match="on"` or `match="off"`), supporting `keepMounted` and CSS transition attributes.
