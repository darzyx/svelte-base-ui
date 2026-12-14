# Differences from MUI Base UI

`svelte-base-ui` aims for full behavioral, accessibility, keyboard, ARIA, `data-*` attribute, and CSS custom property parity with [MUI Base UI](https://github.com/mui/base-ui) (`v1.9.0`, commit `ad7ecda5296b0295b41a51ecb01fce6204acd099`).

Where Svelte 5 idioms provide a cleaner developer experience—or where an upstream bug is fixed—this document records every user-facing difference. Internal architectural notes live in [docs/decisions/](./decisions/).

---

## Intentional Svelte 5 API Adaptations

### 1. Native HTML Attributes & Event Names
- Standard HTML attributes use Svelte's native names: `class` (not `className`), `for` (not `htmlFor`), and lowercase DOM event handlers (`onclick`, `onkeydown`, `onpointerdown`) typed with `BaseUIEvent<E>`.
- `class` supports Svelte 5's `ClassValue` (strings, arrays, objects) as well as Base UI's `(state) => ClassValue` callback.
- Base UI custom callbacks keep camelCase names (`onOpenChange`, `onValueChange`, `onCheckedChange`, `onOpenChangeComplete`, etc.).

### 2. Polymorphic Rendering via `render` Snippets
- Instead of React element cloning (`render={<a />}`), every DOM-rendering part accepts a Svelte 5 `render` snippet: `render?: Snippet<[props: Record<string, any>, state: State]>`.
- Internal refs, Floating UI wiring, and observers are attached via `createAttachmentKey()` inside `props`, so spreading `{...props}` in your snippet wires everything automatically.
- `class` in `props` is always resolved to a `string` so custom child components receive a standard class string.

### 3. Two-Way Binding (`$bindable`) & Locking State
- Stateful props support uncontrolled (`default*`), controlled (`value` + `on*Change`), and Svelte two-way binding (`bind:open`, `bind:value`, `bind:checked`, `bind:ref`).
- Because Svelte 5 does not distinguish a one-way prop (`open={x}`) from a two-way bound prop (`bind:open={x}`) inside a child component, non-canceled changes update the prop locally so `bind:*` works natively. Note that if you pass a one-way prop `open={x}` without `bind:` and let the child mutate it locally, later assigning `x` to the *same* value it already had in the parent won't re-trigger Svelte's prop update. Prefer `bind:open={x}` for two-way sync, or `onOpenChange` + `eventDetails.cancel()` / function bindings (`bind:open={() => value, next => { ... }}`) for strictly controlled or locked state.
- When a controlled/locked binding rejects a write, form-control hidden inputs (`Switch`, `Checkbox`, `Radio`, etc.) are immediately synced back to the accepted state so native form submission never diverges from the UI.
- Never mutate bound array values in place; `svelte-base-ui` always emits new array references, and default item equality (`isItemEqualToValue`) is `$state`-proxy-safe.

### 4. Imperative Actions via `bind:this`
- Upstream's `actionsRef` (`actionsRef.current?.close()`, `unmount()`, `validate()`) is replaced by native Svelte exported component methods accessed with `bind:this`:
  ```svelte
  <Dialog.Root bind:this={dialog}>...</Dialog.Root>
  <!-- dialog.close(), dialog.unmount() -->
  ```

### 5. Dynamic List Item Snippet (`Combobox.List`, `Autocomplete.List`)
- In Svelte 5, every `children` snippet is compiled as a function, so `typeof children === 'function'` cannot distinguish static children from an item-rendering callback.
- `Combobox.List` and `Autocomplete.List` provide a dedicated `{#snippet item(value, index)}` prop for data-driven rendering, while `children` renders static/manual items.
- Value and payload parts (`Dialog.Root`, `Popover.Root`, `Select.Value`, `Combobox.Value`, `Autocomplete.Value`, `Meter.Value`, `Progress.Value`) use `children: Snippet<[...]>` directly.

### 6. Reactive `use*` Helpers
- Public reactive helpers preserve Base UI's `use*` names (`useDirection`, `useToastManager`, `Combobox.useFilter`, `Combobox.useFilteredItems`, `useMediaQuery`) and return reactive Svelte 5 getter objects/classes. Do not destructure their return values if you want reactivity to stay live.
- `useMediaQuery` wraps Svelte 5's built-in `MediaQuery` from `svelte/reactivity`.

### 7. Type Exports
- TypeScript does not merge namespace declarations with `.svelte` component default exports. Component types are exported as flat names (`DialogRootProps`, `DialogRootState`, `DialogRootChangeEventDetails`, etc.) alongside namespace re-exports from each entrypoint.

### 8. Transitions & Svelte `transition:` Interop
- CSS transitions and animations (`data-starting-style`, `data-ending-style`, `getAnimations()`) are the primary supported animation mechanism, matching Base UI.
- Because Svelte 5's `transition:` directives use the Web Animations API, `getAnimations()` can await compatible transitions, though complex custom JS `tick`-based Svelte transitions are not guaranteed to coordinate with `data-ending-style` unmount timing.

### 9. Omitted React-Only & Unexported Internals
- React-only shims (`useSyncExternalStore`, `fastHooks`, `safeReact`, `reactVersion`, `getReactElementRef`, `useRenderElement` React hook, `resolveValueLabel` React JSX rendering helper) are omitted. Non-JSX value serialization for `{ value, label }` objects is implemented directly in `internals/serializeValue.ts`.
- Unexported `v1.9.0` temporal date-adapter internals (`./internals/temporal*`) are omitted because no public `v1.9.0` component uses them.

### 10. Portal Tree Dismissal, ScrollArea Style Injection & Test Suite Parity
- **Nested portal dismissal:** Upstream relies on React's synthetic event bubbling across React portals (`insideReactTree`) to distinguish presses inside nested popups from outside presses. `svelte-base-ui` combines unified `FloatingTree` / `FloatingNode` membership with a lightweight `portalTree` origin registry so both FloatingTree-coordinated popups and arbitrary nested DOM portals preserve upstream dismissal semantics cleanly.
- **ScrollArea WebKit scrollbar rule:** `ScrollArea.Viewport` emits its CSP-aware `::-webkit-scrollbar { display: none }` stylesheet via `<svelte:head>` for SSR zero-flash (honoring both `CSPProvider.nonce` and `CSPProvider.disableStyleElements`) and also injects into Shadow DOM roots when mounted inside a `ShadowRoot`.
- **1:1 upstream test suite parity & logged React-only omissions:** Every public component, all 7 upstream shared popup conformance harnesses (`describePopupConformance`, `describeDialogRootShared`, `describePopupFocusProps`, `describeDetachedTriggersConformance`, `describeViewportConformance`, `describePopupListConformance`, plus 3-engine Playwright browser `positioner`/`popup`/`viewport` conformance suites), `floating`, `internals`, and `utils` port upstream `v1.9.0` unit, SSR/hydration, and 3-engine Playwright browser tests (Chromium, WebKit, Firefox) 1:1. Only genuinely React-specific tests are omitted:
  - React `<React.StrictMode>` double-effect/double-mount tests (`SelectGroupLabel`, `SelectRoot`, `ComboboxRoot`, `MenuFilterRoot.webkit`, `useItemRegistry`, `CompositeList` StrictMode assertions).
  - React 17 `useId` fallback (`MenuFilterRoot.react17`, `useId.react17`) and React 19 `Activity` / `Suspense` / `react.lazy` / `captureOwnerStack` / `hydrateRoot` tests (`MenuFilterRoot`, `MenuSubmenuTrigger`, `TooltipRoot`, `TabsRoot`, `CollapsiblePanel`, `Toast`, `resolvePopupLabel`, `resolveRenderedId`).
  - React JSX element cloning / VNode inspection tests (`render={<... />}`, `forwardRef`, `React.Context.displayName`, `ReactStore` `useSyncedValues`, `createRenderer` internals) such as `useMenuFilterItem` VNode text checks, `NavigationMenuRootContext`, `SelectStore` `useSyncedValues`, and `ComboboxRootContext` split React perf contexts.
  - Unreleased upstream `internals/temporal-adapter-*` tests (not used by any public `v1.9.0` component) and `test/regressions` visual screenshot diffs (coupled to MUI Argos docs infra).
  - Browser-engine conditionals (`skipIf`) mirror upstream browser/platform capability guards (WebKit/Gecko pointer-lock and touch-event quirks, Blink-only `onbeforematch` / click-after-pointerdown checks).
  - Exact per-component test counts are mechanically generated in [docs/UPSTREAM.md](./UPSTREAM.md).

---

## Upstream Bug Fixes & Cross-Browser Hardening

- **WebKit & Firefox `FloatingFocusManager` `restoreFocus` on focused node removal:** Unlike Chromium, WebKit and Firefox do not dispatch `focusout` when a focused element is removed from the DOM (for example, when removing a focused child on `pointerdown`). `FloatingFocusManager` adds a gated `MutationObserver` fallback when `restoreFocus` is enabled so focus is reliably restored to the popup / previous tabbable element across all three engines (covered by `FloatingFocusManager.browser.test.ts` and `PopoverRoot.browser.test.ts`).
- **Shadow DOM child-floating focus containment (`FloatingFocusManager`):** When focus moves into a child floating popup portaled inside an open `ShadowRoot`, the light-DOM `focusout` event's `relatedTarget` is retargeted to the shadow host element. `FloatingFocusManager` checks shadow-host containment against the active element inside the shadow root for child floating nodes as well as the current popup, preventing premature `focusOut` dismissal of parent menus/popups (covered by `MenuSubmenuTrigger.browser.test.ts` and `MenuFilterSubmenuRoot.test.ts`).
