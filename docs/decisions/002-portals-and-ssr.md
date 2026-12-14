# ADR 002: Portals, `PrehydrationScript` & SSR Hydration

## Context

Popups, dialogs, drawers, menus, tooltips, selects, and toasts render into a portal container (default `document.body`). Meanwhile, `Tabs.Indicator` and `Slider.Thumb` rely on upstream's `PrehydrationScript` to avoid layout flashes before client hydration.

## Decision

1. **Client-mounted DOM-moving portal:** `Portal` renders nothing during SSR (matching upstream, including when `keepMounted` is set). After client mount (`mounted = true` via `$effect`), an attachment moves the portal wrapper node into `container` (default `document.body`) and cleans up on unmount. This preserves Svelte context and reactive ownership without creating a disconnected `mount()` root.
2. **`PrehydrationScript` port:** Port `PrehydrationScript` cleanly using `{@html}` inline `<script>` during SSR with `CSPProvider` nonce support, and stub it out in client bundles via package `"imports"` (`#prehydration/*` browser condition).
3. **Stable IDs & hydration verification:** Generate all internal IDs exclusively with `$props.id()`. Include an SSR → client `hydrate()` test in `describeConformance` asserting zero hydration mismatch warnings and stable ARIA links.
