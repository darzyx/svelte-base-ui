# AGENTS.md — `svelte-base-ui`

## North Star

Build a production-ready Svelte 5 library that users can adopt immediately—matching [MUI Base UI](https://github.com/mui/base-ui) on behavior, accessibility, and cross-browser rigor, and improving on it wherever idiomatic Svelte 5 ergonomics or upstream bug fixes make it unambiguously better. Never treat anything as a prototype or "good enough for v0.1." Preserve Base UI's battle-tested cross-browser workarounds (Safari/WebKit, iOS touch & virtual keyboard, Firefox, Shadow DOM, RTL, screen readers) even when headless Chromium passes—only real-hardware iOS and physical screen-reader sign-off should remain before a public `1.0.0`.

---

## Core Principles

1. **User experience comes first.** Start from what feels effortless, accessible, and native—both for end users (keyboard, screen reader, touch, pointer, RTL, reduced motion) and for developers writing Svelte 5. Port Base UI's user experience, not React's internals.
2. **Complete, production-grade parity.** Every component, sub-part, ARIA contract, keyboard interaction, `data-*` state attribute, CSS variable, SSR/hydration path, and edge case expected from Base UI must be present.
3. **One coherent system, not 38 separate widgets.** Every component shares the exact same core primitives—`render` snippets with stable attachments, `mergeProps`, unified `$bindable`/uncontrolled state with `BaseUIChangeEventDetails`, transition lifecycles, and conformance suites. Never invent one-off patterns in a single component; improve the shared primitive instead.
4. **Fast by design.** Lean into Svelte 5's fine-grained reactivity. Keep state updates O(1) in large lists (`Select`, `Combobox`, `Menu`), avoid layout thrashing, keep runtime dependencies minimal (`@floating-ui/dom`, `@floating-ui/utils`), and preserve strict tree-shaking (`sideEffects: false` + subpath exports).
5. **Correctness over shortcuts.** Build for the long term even when the right fix takes more work. Never ship workarounds, weakened assertions, test sleeps (`setTimeout` to paper over races), or unlogged test skips. Real browsers (Chromium, WebKit, Firefox) and SSR hydration are the source of truth.
6. **Simple, with zero bloat.** Every file, abstraction, rune, and line of code must earn its place. Leave React-only machinery behind (`useSyncExternalStore`, `useStableCallback`, `fastHooks`, synthetic ref plumbing) and keep the codebase crisp and readable.
7. **Transparent, lawful, and built for the world.** `svelte-base-ui` is an independent, unofficial, MIT-licensed derivative work of [MUI Base UI](https://github.com/mui/base-ui), not affiliated with MUI. Strictly honor the MIT license and preserve MUI's copyright notices, record every intentional divergence and fixed upstream bug in `docs/DIFFERENCES.md`, and write all code, docs, and commits for a public open-source audience (repo-relative links only—never leak local machine paths).
8. **Outcomes over dogma.** Earlier decisions—whether from a maintainer's prompt, a prior plan, an upstream convention, or an initial API draft—are hypotheses, not sacred rules. If implementation experience, TypeScript ergonomics, real-browser testing, or peer review reveals a clearly better design, challenge it and pivot coherently across the entire library.

### Tie-Breaker: Parity vs. Improvement

- **Behavior** matches upstream `mui/base-ui@v1.10.0` by default.
- **API divergence** is allowed only for genuine Svelte 5 idioms (and must be documented in `docs/DIFFERENCES.md`).
- **Behavior divergence** is allowed only when fixing a confirmed upstream bug—each accompanied by a regression test and an entry in `docs/DIFFERENCES.md`.

---

## Svelte 5 Engineering Standards

- **Modern Svelte 5 only (`svelte >= 5.58.0`).** Use runes (`$state`, `$state.raw`, `$derived`, `$effect`, `$props`, `$bindable`), `$props.id()`, snippets (`Snippet`, `{@render}`), attachments (`{@attach}`, `createAttachmentKey()`), and typed `createContext`. Never use Svelte 4 syntax (`export let`, `$:`, `createEventDispatcher`, `<slot>`, or `use:` actions where `{@attach}` applies).
- **IDs & SSR/Hydration.** Use `$props.id()` exclusively for generated IDs (never module-level counters). Never touch `window`, `document`, `Element`, or observers during module evaluation or SSR. Port `PrehydrationScript` cleanly for SSR flash prevention (`Tabs.Indicator`, `Slider.Thumb`) with `CSPProvider` nonce support and client stubbing.
- **Polymorphic rendering & `nativeButton`.** Every DOM-rendering part supports:
  - `render?: Snippet<[props: Record<string, any>, state: State]>`
  - `class?: ClassValue | ((state: State) => ClassValue)` — always resolved to a `string` in `props`.
  - `style?: string | StyleProperties | ((state: State) => string | StyleProperties)` — serialized cleanly; imperatively updated styles (`--anchor-width`, Floating UI transforms) must not be clobbered by reactive `style` attributes.
  - `ref?: HTMLElement | null` via `$bindable(null)`.
  - `nativeButton` (plus dev warning when mismatched) on all button-rendering parts so non-`<button>` elements rendered via `render` get proper `role`, `tabindex`, and keyboard activation.
- **Attachment identity & `mergeProps` rules (critical).**
  - Create attachment functions **once** per component instance. Read reactive state inside them only via nested `$effect`s or `untrack` so `{@attach}` never tears down Floating UI / focus traps / observers on state changes.
  - `mergeProps` must iterate with `Reflect.ownKeys` so `Symbol` attachment keys from `createAttachmentKey()` are preserved.
  - All user-cancellable DOM event handlers (`onclick`, `onkeydown`, `onpointerdown`, lowercase DOM names only, typed with `BaseUIEvent<E>`) **must** flow through `props` and `mergeProps`—never `addEventListener` inside an attachment—so `event.preventBaseUIHandler()` works reliably. Attachments are strictly for refs, observers, and `document`/`window`-level listeners.
- **State, `$bindable`, proxies & change events.**
  - Never pass a fallback argument to `$bindable()` state props (`let { open = $bindable(), defaultOpen = false } = $props()`); treat `undefined` as uncontrolled and resolve `default*` separately.
  - When a change is not canceled, assign the bindable prop so `bind:*` works natively. Locking state uses `eventDetails.cancel()` or Svelte 5 function bindings (`bind:open={() => val, setter}`).
  - Port the full `BaseUIChangeEventDetails` (`reason`, `event`, `cancel`, `allowPropagation`, `isCanceled`, `isPropagationAllowed`, `trigger`) and `reasons` constants.
  - Always reassign arrays (never mutate `$state` proxies in place). Default `isItemEqualToValue` must be `$state`-proxy-safe.
- **Portals.** Client-mounted DOM-moving attachment rendering nothing on SSR (matching upstream), preserving Svelte context and reactive ownership.
- **Imperative actions.** Expose component actions (`close()`, `unmount()`, `validate()`) via Svelte exported functions accessed with `bind:this`.
- **Snippets on list/value parts.** Use `{#snippet item(value, index)}` on `Combobox.List` and `Autocomplete.List` (where Svelte can't distinguish function vs. static `children`). Value/payload parts (`Dialog.Root`, `Popover.Root`, `Select.Value`, `Combobox.Value`, `Autocomplete.Value`, `Meter.Value`, `Progress.Value`) use `children: Snippet<[...]>`.
- **Naming & TypeScript exports.**
  - Public reactive helpers keep upstream `use*` names (`useDirection`, `useToastManager`, `Combobox.useFilter`, `Combobox.useFilteredItems`, `useMediaQuery` built on `svelte/reactivity`'s `MediaQuery`) returning reactive getter objects/classes (never destructure). Internal helpers use `create*`.
  - Export flat TypeScript types (`DialogRootProps`, `DialogRootState`, etc.) plus namespace re-exports from each entrypoint's `index.ts`.
  - Use O(1) per-item highlight signals in `Composite` rather than O(n) derived comparisons across large lists.

---

## Testing & Verification Checklist

This is the single canonical verification gate. Every core primitive and component must pass all items before being marked complete:

1. **Lint & types:** `pnpm lint` and `pnpm check` (`svelte-check` + `tsc --noEmit`, zero errors, zero implicit `any`).
2. **Unit tests (`unit` project — `jsdom` with `resolve.conditions: ['browser']`):** All applicable upstream unit tests plus Svelte-specific tests (`$bindable` + `cancel()`, proxy-safe equality, `render` snippet + attachment stability, `ClassValue`).
3. **Real-browser tests (`browser` project — Playwright via `@vitest/browser-playwright`):** All applicable upstream browser tests (`!isJSDOM` + applicable `test/e2e` specs). Chromium runs on every change; **WebKit and Firefox** projects must pass at every phase gate and in CI. No `setTimeout` sleeps in tests to paper over races (legitimate component timers like hover delays/toast durations are fine). `skipIf` is allowed only when mirroring upstream browser conditionals and logged in the parity ledger.
4. **SSR & hydration tests (`ssr` project — Node default conditions + client `hydrate()`):** Zero SSR crashes and zero hydration mismatch warnings with stable `$props.id()` ARIA links.
5. **Conformance suites:** `describeConformance` (including hydration check) plus all applicable popup/positioner/viewport/detached-trigger suites.
6. **Package integrity:** `pnpm build && pnpm test:package` (`svelte-package`, `publint`, `attw --profile esm-only`) passes cleanly.
7. **Docs & parity ledger:** Update `docs/components/<name>.md`, mechanically tracked `docs/UPSTREAM.md` (export & test ledger), user-facing `docs/DIFFERENCES.md`, and internal ADRs in `docs/decisions/` as needed.

---

## Review Protocol

At every major architectural gate (core runtime + Popover spike, Floating UI/popup engine, and each completed component tier) and during any peer review:

1. **Audit against all 8 Core Principles** and the **Svelte 5 Engineering Standards**—explicitly check for drift against the golden reference components (`Switch`, `Popover`), React-ism leaks, attachment re-creation bugs, weakened tests, or dropped Safari/WebKit/Firefox workarounds.
2. **Challenge prior assumptions.** If an earlier design decision causes friction, TypeScript ugliness, or ergonomic awkwardness, pivot cleanly across the entire library rather than patching around it locally.
3. **Verify against upstream `mui/base-ui@v1.10.0`** (`37df60d928737a60a7068da7adf8e7513147ee25`) and confirm `docs/UPSTREAM.md` and `docs/DIFFERENCES.md` are completely accurate.
