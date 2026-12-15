# Changelog

All notable changes to `svelte-base-ui` will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
