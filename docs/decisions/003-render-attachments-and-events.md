# ADR 003: `render` Snippets, Attachment Identity, `mergeProps` & Event Delegation

## Context

Svelte 5 `{@attach fn}` tears down and re-runs whenever `fn` changes reference identity or reads reactive state synchronously inside its body. Additionally, Svelte delegates standard DOM event props (`onclick`, `onkeydown`, `onpointerdown`) to the root while `element.addEventListener` inside an attachment fires directly on the target element *before* delegated handlers.

## Decision

1. **Stable attachment identity:** Create every attachment function **once** per component instance. Any reactive reads inside an attachment must live inside nested `$effect`s or `untrack()`.
2. **Symbol-preserving `mergeProps`:** `mergeProps` iterates with `Reflect.ownKeys` so `Symbol` keys created by `createAttachmentKey()` are preserved across prop merges. Same-key attachment collisions compose both cleanups cleanly without regenerating keys on unrelated prop updates.
3. **Cancellable handlers through props only:** Every user-cancellable internal DOM event handler (`onclick`, `onkeydown`, `onpointerdown`, etc., lowercase names only, `BaseUIEvent<E>`) flows through `props` and `mergeProps`—never `addEventListener` inside an attachment—so user handlers run first and `event.preventBaseUIHandler()` works reliably. Attachments are strictly for refs, observers, Floating UI `autoUpdate`, and `document`/`window` listeners.
4. **Classes, styles & `nativeButton`:** Resolve `class` to a `string` in `props`. Serialize `StyleProperties` cleanly. Keep imperatively updated styles (`--anchor-width`, Floating UI transforms) separate from reactive `style` attributes so Svelte never clobbers them. Support `nativeButton` (with dev warning on element mismatch) on all button-rendering parts.
