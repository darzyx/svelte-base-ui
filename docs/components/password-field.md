# Password Field (Preview)

> [!NOTE]
> Preview API — matches upstream `PasswordFieldPreview` in `mui/base-ui@v1.10.0`. The API may change in future releases.

A password input with an accessible visibility toggle that manages masking, autocomplete, form reset/submission, and Field integration.

## Usage

```svelte
<script lang="ts">
  import { PasswordFieldPreview as PasswordField } from 'svelte-base-ui/password-field';

  let value = $state('');
  let revealed = $state(false);
</script>

<PasswordField.Root bind:revealed>
  <PasswordField.Group>
    <PasswordField.Input bind:value placeholder="Enter password" />
    <!-- Keep aria-label static; aria-pressed announces the toggled state to screen readers. -->
    <PasswordField.Toggle aria-label="Show password">
      <PasswordField.ToggleIndicator match="off">Show</PasswordField.ToggleIndicator>
      <PasswordField.ToggleIndicator match="on">Hide</PasswordField.ToggleIndicator>
    </PasswordField.Toggle>
  </PasswordField.Group>
</PasswordField.Root>
```

## Parts

- `PasswordFieldPreview.Root`: Manages visibility state (`revealed` / `defaultRevealed` / `onRevealedChange`) and coordinates `Input` and `Toggle`.
- `PasswordFieldPreview.Group`: Optional grouping wrapper sharing `data-revealed` and `data-disabled` state attributes.
- `PasswordFieldPreview.Input`: Masked `<input>` with automatic `autocomplete="current-password"` / `"off"` switching, native browser reveal button suppression, and full `Field` integration.
- `PasswordFieldPreview.Toggle`: Native `<button>` (supports `nativeButton`) toggling visibility with `aria-pressed` while preserving focus and text selection on pointer press. Keep its accessible label static (for example, `aria-label="Show password"`) so screen readers announce the pressed state cleanly.
- `PasswordFieldPreview.ToggleIndicator`: Renders an indicator matched to visibility (`match="on"` or `match="off"`).
