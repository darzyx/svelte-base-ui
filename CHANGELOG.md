# Changelog

All notable changes to `svelte-base-ui` will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0-rc.3] - 2026-12-18

Updated to full parity with [`mui/base-ui@v1.10.0`](https://github.com/mui/base-ui/releases/tag/v1.10.0) (`37df60d928737a60a7068da7adf8e7513147ee25`).

### Added

- **New `ListboxPreview` component (Preview)** (`svelte-base-ui/listbox`): `Root`, `Label`, `List`, `Group`, `GroupLabel`, `Item`, and `ItemIndicator` with single, multiple, and opt-in selection, O(1) highlight tracking, roving focus, keyboard navigation, and typeahead.
- **New `PasswordFieldPreview` component (Preview)** (`svelte-base-ui/password-field`): `Root`, `Group`, `Input`, `Toggle`, and `ToggleIndicator` with SSR-safe masking, focus/selection preservation, native reveal suppression, form submit/reset masking, and full `Field` integration.
- **Filterable `Select`**: Added `Select.FilterProvider`, `Select.Input`, `Select.Clear`, `Select.Empty`, `Select.useFilter`, and `onItemHighlighted`.
- **Generic `Menu.RadioGroup`**: Typed `Menu.RadioGroup` generically over `Value`.
- **New internal export**: `./internals/resolveRenderedId`.

### Fixed & Improved

- **Core runtime & popups**: Batched `getAnimations()` lookups across simultaneously closing elements, SVG element support in animation/open-change hooks, device-pixel rounding for Viewport popup positions, late-mounting arrow centering and capped flip recalculation, topmost Escape/press layer tracking, dropped IME composition handling, shadow-DOM-safe containment, boundary-scoped interactive checks, `aria-live="off"` hiding outside modal popups, synchronous modal focus-guard trapping, portal container ref waiting, and unified popup open-change rules.
- **Form & display controls**: Hydration-safe runtime locale formatting (`Meter`, `Progress`, `Slider`), zero-size pinned hidden inputs with `invalid`-event expansion (`Checkbox`, `Switch`, `Radio`, `NumberField`, `OTPField`, `Combobox`, `Select`), `aria-label` precedence over associated labels, `CheckboxGroup` parent cycle fixes, `RadioGroup` disabled tab-stop fixes, `Slider` edge-aligned thumb resize and hidden input alignment, `NumberField` locale/negative/unit/non-Latin/decimal stepping and native form ownership, `OTPField` external shrink focus redirect and form submission, `ScrollArea` Safari large-content scroll performance and `content-visibility: hidden` handling, `Tabs` static list mount scrolling, `Toolbar` mount focus tab stop and portaled key isolation, and `Toast` timer suspend/resume, focus restoration, and pointer collapse.
- **Overlays, menus & combobox**: `Dialog` document-target outside press and portaled key propagation, `Drawer` iOS 27 and Android virtual keyboard fixes plus single-owner swipe touch arbitration and fractional/reversed scroll-edge swiping, `Popover` hover-trigger Tab and exit-animation focus retention, `Tooltip` & `PreviewCard` disabled root and simplified delay group/inline rect, `NavigationMenu` top-level popup nesting and popup-owned size transitions, `Menu` / `Menubar` / `ContextMenu` drag-release focus, filter query retention, Tab/Escape/shadow-DOM fixes, and `Combobox` / `Autocomplete` highlight preservation, whitespace matching, autofill isolation, and `data-instant` support.

## [1.0.0-rc.2] - 2026-12-15

### Changed

- Updated README and package description, and rewrote relative documentation links to GitHub URLs in the published npm README.
- Clarified Svelte `:global(...)` styling guidance in `docs/overview/styling.md` and `@next` install command in `docs/overview/quick-start.md`.

## [1.0.0-rc.1] - 2026-12-15

Initial release candidate achieving full behavioral, accessibility, TypeScript, and test parity with [`mui/base-ui@v1.9.0`](https://github.com/mui/base-ui/releases/tag/v1.9.0) (`ad7ecda5296b0295b41a51ecb01fce6204acd099`), built natively for Svelte 5 (`>= 5.58.0`).

### Added

- **All 38 unstyled UI components:** Accordion, Alert Dialog, Autocomplete, Avatar, Button, Checkbox, Checkbox Group, Collapsible, Combobox, Context Menu, Dialog, Drawer, Field, Fieldset, Form, Input, Menu, Menubar, Meter, Navigation Menu, Number Field, OTP Field, Popover, Preview Card, Progress, Radio, Radio Group, Scroll Area, Select, Separator, Slider, Switch, Tabs, Toast, Toggle, Toggle Group, Toolbar, and Tooltip.
- **All 6 public providers & utilities:** `CSPProvider`, `DirectionProvider` / `useDirection`, `mergeProps`, `Render` (`use-render`), `useMediaQuery`, and `types`.
- **All 29 applicable internal subpath exports** (`./internals/*`) with strict ESM-only tree-shaking (`"sideEffects": false`) verified via `publint` and `@arethetypeswrong/cli`.
- **Idiomatic Svelte 5 architecture:**
  - Native runes (`$state`, `$derived`, `$effect`, `$bindable`, `$props.id()`), `Snippet` rendering (`render` snippets + `{#snippet item}`), and stable `{@attach}` attachments.
  - Full `BaseUIChangeEventDetails` (`reason`, `event`, `cancel`, `allowPropagation`, `trigger`) and `BaseUIEvent<E>` (`preventBaseUIHandler()`).
  - First-class SSR & hydration safety with deterministic `$props.id()` ARIA wiring and `PrehydrationScript` support (`Tabs.Indicator`, `Slider.Thumb`).
- **Comprehensive verification & documentation:**
  - 522 runtime test files across unit (`jsdom`), SSR/hydration (Node + client `hydrate()`), and real-browser Playwright suites (Chromium, WebKit, Firefox).
  - All 41 applicable upstream compile-time TypeScript `.spec.*` type-inference suites verified by `svelte-check` + `tsc --noEmit`.
  - Complete component docs (`docs/components/`), architecture decisions (`docs/decisions/`), [DIFFERENCES.md](./docs/DIFFERENCES.md), and mechanically generated [UPSTREAM.md](./docs/UPSTREAM.md).

### Remaining Before `1.0.0`

- Manual verification on real iOS hardware (Safari touch & virtual keyboard) and physical screen readers (VoiceOver, NVDA).
