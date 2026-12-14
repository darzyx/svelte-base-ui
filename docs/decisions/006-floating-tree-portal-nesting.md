# ADR 006: `FloatingTree` Participation Across Portaled Popups

## Context

In React, synthetic events bubble through the logical React component tree even across `ReactDOM.createPortal` boundaries. Upstream MUI Base UI relies on this (`insideReactTree` in `useDismiss` and `FloatingFocusManager`) to distinguish a click inside a portaled child popup (e.g., a `Select` or `Menu` opened inside a `Popover` or `Dialog`) from an outside press on the parent popup.

In Svelte 5, DOM events are native browser events and bubble strictly along the physical DOM tree, not the Svelte component tree. When a child popup is portaled to `document.body`, clicking inside it never triggers capture listeners on the parent popup's DOM node.

## Decision

1. **Uniform `FloatingTree` + `FloatingNode` participation:** Every popup component (`Popover`, `Dialog`, `AlertDialog`, `Drawer`, `Tooltip`, `PreviewCard`, `Menu`, `ContextMenu`, `Select`, `Combobox`, `Autocomplete`) checks `useFloatingTree()`.
   - Top-level tree-owning popups (`Popover`, `Dialog`, `Menu`, etc.) join an existing `FloatingTree` if one is present in Svelte context, or create a new `FloatingTree` if none exists.
   - Leaf or auxiliary popups (`Tooltip`, `PreviewCard`, etc.) register a `FloatingNode` whenever rendered inside an existing `FloatingTree`.
2. **Tree-aware outside-press & focus-out checks:** `createDismiss` and `FloatingFocusManager` consult `getNodeChildren(tree.nodes, nodeId)` and `getNodeAncestors(tree.nodes, nodeId)` to treat events inside any descendant or ancestor floating element in the tree as inside the logical popup hierarchy.
3. **Document-level Escape deduplication:** Because multiple open popups attach `keydown` listeners to `document`, `event.stopPropagation()` alone cannot stop sibling listeners on the same `document` target. `createDismiss` tracks consumed Escape events in a module-scoped `WeakSet<KeyboardEvent>` (`handledEscapeEvents`), respecting `bubbles.escapeKey` and `eventDetails.allowPropagation()`.

## Consequences

- Any combination of nested popups (e.g., `Tooltip` or `Select` inside `Popover` inside `Dialog`) behaves identically to upstream without relying on React's synthetic event tree.
- Every new popup component MUST register a `FloatingNode` when inside a `FloatingTree` and expose its `floatingElement` on its `FloatingContext` node.
