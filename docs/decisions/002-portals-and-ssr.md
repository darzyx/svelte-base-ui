# ADR 002: Portals, `PrehydrationScript` & SSR Hydration

## Context

Popups, dialogs, drawers, menus, tooltips, selects, and toasts render into a portal container (default `document.body`). Meanwhile, `Tabs.Indicator` and `Slider.Thumb` rely on upstream's `PrehydrationScript` to avoid layout flashes before client hydration.

## Decision

1. **Client-mounted DOM-moving portal:** `Portal` renders nothing during SSR (matching upstream, including when `keepMounted` is set). After client mount (`mounted = true` via `$effect`), an attachment moves the portal wrapper node into `container` (default `document.body`) and cleans up on unmount. This preserves Svelte context and reactive ownership without creating a disconnected `mount()` root.
2. **`PrehydrationScript` port:** Port `PrehydrationScript` cleanly using `{@html}` inline `<script>` with `CSPProvider` nonce support, shipping the identical tiny script string in server and client bundles so Svelte 5's dev hydration hash check (`check_hash`) never warns, then unmounting the `<script>` once hydrated (`hydrated = true` via `$effect`).
3. **Reactive positioner styles:** Matching upstream `usePositioner`, Floating UI positioner/arrow geometry (`transform`, `--anchor-width`, etc.) flows reactively through `props.style` in `Render.svelte` rather than imperatively mutating `el.style`, paired with WeakMap-cached event handler wrappers in `mergeProps` so reactive style updates never churn DOM event listeners or get clobbered by user `style` props.
4. **Stable IDs & hydration verification:** Generate all internal IDs exclusively with `$props.id()`. Include a real SSR → client `hydrate()` test harness asserting zero hydration mismatch warnings and stable ARIA links.
