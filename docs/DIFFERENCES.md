# Differences from MUI Base UI

`svelte-base-ui` aims for full behavioral, accessibility, keyboard, ARIA, `data-*` attribute, and CSS custom property parity with [MUI Base UI](https://github.com/mui/base-ui) (`v1.10.0`, commit `37df60d928737a60a7068da7adf8e7513147ee25`).

Where Svelte 5 idioms provide a cleaner developer experience—or where an upstream bug or cross-browser edge case is handled differently—this document records every user-facing difference. Internal architectural notes live in [docs/decisions/](./decisions/).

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
- `Slider.Thumb` mounts its hidden range `<input>` alongside a custom `render` snippet and moves it into the rendered thumb element post-hydration (removing it cleanly if `render` toggles at runtime).

### 3. Two-Way Binding (`$bindable`) & Locking State

- Stateful props support uncontrolled (`default*`), controlled (`value` + `on*Change`), and Svelte two-way binding (`bind:open`, `bind:value`, `bind:checked`, `bind:ref`).
- Because Svelte 5 does not distinguish a one-way prop (`open={x}`) from a two-way bound prop (`bind:open={x}`) inside a child component, non-canceled changes update the prop locally so `bind:*` works natively. Note that if you pass a one-way prop `open={x}` without `bind:` and let the child mutate it locally, later assigning `x` to the _same_ value it already had in the parent won't re-trigger Svelte's prop update. Prefer `bind:open={x}` for two-way sync, or `onOpenChange` + `eventDetails.cancel()` / function bindings (`bind:open={() => value, next => { ... }}`) for strictly controlled or locked state.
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
- `useMediaQuery` accepts either a static `string` or a reactive getter `() => string`, honors `noSsr` (defaulting to the SSR snapshot on initial mount and syncing to live `matchMedia` in `$effect` when `noSsr` is `false`—note that client-mounted components after hydration also start from the SSR snapshot for one effect tick unless `noSsr: true` is passed), and uses Svelte 5's `MediaQuery` from `svelte/reactivity` for static client-only queries.

### 7. Type Exports

- TypeScript does not merge namespace declarations with `.svelte` component default exports. Component types are exported as flat names (`DialogRootProps`, `DialogRootState`, `DialogRootChangeEventDetails`, etc.) alongside namespace re-exports from each entrypoint.

### 8. Transitions & Svelte `transition:` Interop

- CSS transitions and animations (`data-starting-style`, `data-ending-style`, `getAnimations()`) are the primary supported animation mechanism, matching Base UI.
- Because Svelte 5's `transition:` directives use the Web Animations API, `getAnimations()` can await compatible transitions, though complex custom JS `tick`-based Svelte transitions are not guaranteed to coordinate with `data-ending-style` unmount timing.

### 9. Architecture & Omitted React-Only Internals

- React-only shims (`useSyncExternalStore`, `fastHooks`, `safeReact`, `reactVersion`, `getReactElementRef`, `useRenderElement` React hook, `resolveValueLabel` React JSX rendering helper) are omitted. Non-JSX value serialization for `{ value, label }` objects is implemented directly in `internals/serializeValue.ts`.
- Unexported `v1.10.0` temporal date-adapter internals (`./internals/temporal*`) are omitted because no public `v1.10.0` component uses them.
- `resolveRenderedId` (exported at `./internals/resolveRenderedId`) and `resolveRenderedAriaLabel` follow the same fallback precedence as upstream; because Svelte `render` snippets are opaque functions rather than inspectable JSX elements, components that register label/title/description IDs also observe the rendered DOM `id` attribute via stable attachments when `render` is provided.
- `createFormatLocale` (used by `Meter`, `Progress`, and `Slider`) formats with `'en-US'` during SSR and initial mount, then transitions to the visitor's runtime locale in `$effect`. Because Svelte 5 does not expose a public hydration-only hook equivalent to React's `useSyncExternalStore` server snapshot, client-only mounts also use `'en-US'` on their first render before switching to the runtime locale in `$effect` without relying on private Svelte internals.
- **List navigation & composite architecture:** `CompositeList` is ported and exported from `./internals/composite` (matching upstream's export surface), and `createListNavigation` + `gridNavigation` are ported as internal floating primitives (`src/floating/interactions`) with full upstream behavioral test suites. Shipped components (`Tabs`, `Accordion`, `Slider`, `OTPField`, `Menubar`, `Select`, `Menu`, `Combobox`) maintain their own Svelte 5 O(1) reactive item registries and list-navigation handlers rather than routing through `CompositeList` or `createListNavigation` directly; `Select`, `Menu`, and `Combobox` share `isStationaryWebKitPointer` (issue #4002) and pointer-modality tracking so keyboard navigation and WebKit stationary-pointer handling match upstream behavior (verified directly on all three components in `popupListWebkitPointer.test.ts`).
- **Runtime dependencies:** `@floating-ui/dom`, `@floating-ui/utils`, and `esm-env` (already a direct dependency of `svelte`, enabling warning-free `svelte-package` builds and bundler dead-code stripping of dev-only warnings).

### 10. Portal Tree Dismissal, ScrollArea Style Injection & Test Suite Parity

- **Nested portal dismissal:** Upstream relies on React's synthetic event bubbling across React portals (`insideReactTree`) to distinguish presses inside nested popups from outside presses. `svelte-base-ui` combines unified `FloatingTree` / `FloatingNode` membership with a lightweight `portalTree` origin registry so both FloatingTree-coordinated popups and arbitrary nested DOM portals preserve upstream dismissal semantics cleanly.
- **SSR `<svelte:head>` style injection (`ScrollArea.Viewport`, `PasswordFieldPreview.Input`):** Both `ScrollArea.Viewport` (`::-webkit-scrollbar { display: none }`) and `PasswordFieldPreview.Input` (suppressing native browser password-reveal icons) emit CSP-aware stylesheets via `<svelte:head>` for SSR zero-flash (honoring `CSPProvider.nonce` and `CSPProvider.disableStyleElements`) and inject deduplicated `<style>` elements into Shadow DOM roots when mounted inside a `ShadowRoot`. Unlike React 19's `href`/`precedence` `<style>` deduplication, multiple `<svelte:head>` instances render one `<style>` tag per mounted instance in the document head.
- **1:1 upstream test suite parity & logged omissions:** Every public component, all 7 upstream shared popup conformance harnesses (`describePopupConformance`, `describeDialogRootShared`, `describePopupFocusProps`, `describeDetachedTriggersConformance`, `describeViewportConformance`, `describePopupListConformance`, plus 3-engine Playwright browser `positioner`/`popup`/`viewport` conformance suites), `floating` (including `createListNavigation` & `gridNavigation`), `internals` (including `CompositeList`), `utils`, and all applicable compile-time TypeScript `.spec.*` type-inference suites (checked by `pnpm check` via `svelte-check` + `tsc --noEmit`) port upstream `v1.10.0` unit, SSR/hydration, type-level, and 3-engine Playwright browser tests (Chromium, WebKit, Firefox) 1:1. Logged omissions are strictly limited to:
  - React `<React.StrictMode>` double-effect/double-mount tests (`SelectGroupLabel`, `SelectRoot`, `ComboboxRoot`, `MenuFilterRoot.webkit`, `useItemRegistry`).
  - React 17 `useId` fallback (`MenuFilterRoot.react17`, `useId.react17`) and React 19 `Activity` / `Suspense` / `react.lazy` / `captureOwnerStack` / `hydrateRoot` tests (`CompositeList` Suspense test, `MenuFilterRoot`, `MenuSubmenuTrigger`, `TooltipRoot`, `TabsRoot`, `CollapsiblePanel`, `Toast`, `resolvePopupLabel`, `resolveRenderedId`).
  - React JSX element cloning / VNode inspection tests (`render={<... />}`, `forwardRef`, `React.Context.displayName`, `ReactStore` `useSyncedValues`, `createRenderer` internals) such as `useMenuFilterItem` VNode text checks, `NavigationMenuRootContext`, `SelectStore` `useSyncedValues`, and `ComboboxRootContext` split React perf contexts.
  - Unreleased upstream `internals/temporal-adapter-*` tests (not used by any public `v1.10.0` component) and `test/regressions` visual screenshot diffs (coupled to MUI Argos docs infra).
  - **Conformance standalone hydration skips:** `describeConformance` marks standalone SSR hydration as skipped (`ctx.skip()`) for context-dependent child parts that require a parent Root; full parent+child hydration is verified in dedicated `*.ssr.test.ts` and root conformance suites.
  - **Browser-engine conditionals (`skipIf` and WebKit test harness notes):** Mirror upstream engine/platform capability guards (WebKit/Gecko pointer-lock and touch-event quirks, Blink-only `onbeforematch` / click-after-pointerdown checks, WebKit-only stationary-mousemove tests). Because `svelte-base-ui` runs the Playwright browser suite on WebKit and Firefox in addition to Chromium:
    - In `SelectFilterRoot.browser.test.ts`, `FloatingFocusManager` intentionally blurs focused inputs inside closing popups on WebKit (matching upstream's Safari scroll-to-bottom prevention), so on WebKit the test verifies the blur occurred and then refocuses the input to still test typing during the exit animation.
    - In `ToastViewport.browser.test.ts`, WebKit does not move focus to native `<button>` elements on mouse click, so pointer-close focus-restoration tests focus the origin button explicitly on WebKit to establish the focused-origin precondition.
  - Exact per-component test counts are mechanically generated in [docs/UPSTREAM.md](./UPSTREAM.md).

---

## Upstream Bug Fixes & Cross-Browser Hardening

- **WebKit & Firefox `FloatingFocusManager` `restoreFocus` on focused node removal:** Unlike Chromium, WebKit and Firefox do not dispatch `focusout` when a focused element is removed from the DOM (for example, when removing a focused child on `pointerdown`). `FloatingFocusManager` adds a gated `MutationObserver` fallback when `restoreFocus` is enabled (clearing its tracked element once restored or when focus leaves the popup) so focus is reliably restored without later false restores (covered by `FloatingFocusManager.browser.test.ts` and `PopoverRoot.browser.test.ts`).
- **Shadow DOM child-floating focus containment (`FloatingFocusManager`):** When focus moves into a child floating popup portaled inside an open `ShadowRoot`, the light-DOM `focusout` event's `relatedTarget` is retargeted to the shadow host element. `FloatingFocusManager` checks shadow-host containment against the active element inside the shadow root for child floating nodes as well as the current popup, preventing premature `focusOut` dismissal of parent menus/popups (covered by `MenuSubmenuTrigger.browser.test.ts` and `MenuFilterSubmenuRoot.test.ts`).
- **`FloatingFocusManager` return-focus & `body` fallback:** Resets `preventReturnFocus` on open, suppresses return focus when dismissed by a native `blur`-originated `focusOut` (preventing focus yank on direct popup blur validation), and falls back to the reference element in `addPreviouslyFocusedElement` when `document.body` held focus prior to open.
- **WebKit `Menu.Trigger` stationary-pointer layout-shift guard:** When opening a menu on `mousedown` synchronously shifts the trigger's layout before `mouseup` (e.g., inserting a sibling control before the trigger), releasing at the exact `mousedown` coordinates (recorded only when the `mousedown` fell inside the trigger's non-zero bounding rect) does not falsely emit `cancelOpen` (covered by `createTriggerFocusGuards.browser.test.ts` and `menu.test.ts`).
- **`Toast.Viewport` hover-pause & focus guards:** Combines focus-guard navigation with `mouseover`/`mouseout` hover tracking for consistent pause/resume behavior across Chromium, WebKit, and Firefox.
- **`Select.Popup` aligned-mode initial scroll guard:** Ignores the single async `scroll` event dispatched by `Select.Popup`'s own programmatic initial `scroller.scrollTop` assignment when `scroller.scrollTop` still matches the assigned target and `0 < initialDiff <= SCROLL_EDGE_TOLERANCE_PX` (applied across engines, specifically guarding Firefox's fractional `maxScrollTop` quantization from nudging `positioner.style.height` after open).
- **`NumberField.ScrubArea` Firefox pointer-lock release guard:** Clears `isScrubbingRef` immediately on `pointerup` before Firefox's 20ms `exitPointerLock` delay so `pointermove` events arriving during the pointer-lock exit window cannot mutate the value or suppress the synthesized click (while still releasing pointer lock if unmounted mid-delay).
- **`Slider.Control` missed-`pointerup` guard:** Checks `event.isTrusted` when ending a drag on missed `pointerup` so synthetic pointer event sequences do not prematurely terminate active drags.
