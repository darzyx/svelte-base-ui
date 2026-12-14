# Accessibility

`svelte-base-ui` preserves MUI Base UI's WAI-ARIA Authoring Practices compliance across keyboard navigation, screen readers, RTL layouts, and touch devices:

- **Stable SSR IDs:** All `aria-controls`, `aria-labelledby`, `aria-describedby`, and `aria-activedescendant` relationships use Svelte 5's `$props.id()` for deterministic SSR and hydration parity.
- **Focus management:** `FloatingFocusManager` handles modal focus trapping, outside-content inerting (`aria-hidden` + `inert`), WebKit blur-on-unmount workarounds, non-modal portal Tab routing via focus guards, and `finalFocus` restoration.
- **Roving tabindex & O(1) highlight:** Composite widgets (`Tabs`, `Toolbar`, `ToggleGroup`, `RadioGroup`, `Menu`, `Select`, `Combobox`) implement full keyboard navigation (Arrow keys, Home/End, typeahead, RTL mirroring) with O(1) highlight tracking.
- **Non-native buttons (`nativeButton={false}`):** Rendering a button part as a non-`<button>` element via `render` automatically applies `role="button"`, `tabindex`, and Enter/Space keyboard activation.
- **Direction (`DirectionProvider`):** Wrap your app in `<DirectionProvider direction="rtl">` to automatically mirror keyboard navigation, slider tracks, and logical Floating UI sides (`inline-start` / `inline-end`).
