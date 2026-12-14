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

### 10. Portal Tree Dismissal, ScrollArea Style Injection & Test Suite Structure
- **Nested portal dismissal:** Upstream relies on React's synthetic event bubbling across React portals (`insideReactTree`) to distinguish presses inside nested popups from outside presses. `svelte-base-ui` replaces that with unified `FloatingTree` / `FloatingNode` membership across all popup components (`Popover`, `Dialog`, `AlertDialog`, `Drawer`, `Menu`, `ContextMenu`, `Select`, `Combobox`, `Tooltip`, `PreviewCard`, `NavigationMenu`).
- **ScrollArea WebKit scrollbar rule:** `ScrollArea.Viewport` emits its CSP-aware `::-webkit-scrollbar { display: none }` stylesheet via `<svelte:head>` for SSR zero-flash (honoring both `CSPProvider.nonce` and `CSPProvider.disableStyleElements`) and also injects into Shadow DOM roots when mounted inside a `ShadowRoot`.
- **Test suite organization:** Every runtime public entrypoint runs the shared conformance + real SSR hydration suite (`describeConformance`). Popup components also run curated Svelte ports of all 7 upstream shared popup conformance harnesses (`describePopupConformance`, `describeDialogRootShared`, `describePopupFocusProps`, `describeDetachedTriggersConformance`, `describeViewportConformance`, `describePopupListConformance`, plus 3-engine Playwright browser `positioner`/`popup`/`viewport` conformance suites) alongside component-level unit suites, cross-component integration suites, and 3-engine Playwright browser tests (Chromium, WebKit, Firefox). Note that these shared harnesses cover core cross-component contracts rather than 100% of upstream's React-specific test matrix (some upstream edge cases—such as pointer-leave highlight clearing, touch-scroll highlight preservation, viewport kept-mounted reopen, detached reparenting/transient root overlap, and React StrictMode/`forwardRef`/element-cloning suites—are not yet ported 1:1). Exact per-component co-located test counts alongside total suite totals are tracked mechanically in [docs/UPSTREAM.md](./UPSTREAM.md).

---

## Upstream Bug Fixes

*(Recorded here as any confirmed upstream `mui/base-ui@v1.9.0` bugs are discovered and fixed, each with a dedicated regression test.)*
