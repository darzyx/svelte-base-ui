# ADR 004: Exports, Naming Conventions, TypeScript Types & O(1) Composite Lists

## Context

Maintaining consistency across 38 components and ~35 internal subpaths requires crisp conventions up front. Additionally, large lists (`Select`, `Combobox`, `Menu` with hundreds of items) suffer O(n) derived recomputations if every item evaluates `$derived(store.highlightedIndex === myIndex)`.

## Decision

1. **Naming:** Public reactive helpers retain upstream `use*` names (`useDirection`, `useToastManager`, `Combobox.useFilter`, `Combobox.useFilteredItems`, `useMediaQuery` built on `svelte/reactivity`'s `MediaQuery`, `useRender`) returning reactive getter objects/classes. Internal helpers use `create*`.
2. **Type exports:** Export flat TypeScript types (`DialogRootProps`, `DialogRootState`, `DialogRootChangeEventDetails`) plus namespace re-exports from each entrypoint's `index.ts`.
3. **List & value snippets:** `Combobox.List` and `Autocomplete.List` use `{#snippet item(value, index)}` for data-driven items alongside static `children`; `*.Value` and payload-driven popup roots use `children: Snippet<[...]>` directly.
4. **O(1) Composite highlight signals:** `Composite` maintains per-item reactive highlight slots (toggling only the previous and next item on highlight change) so arrow-key navigation stays O(1) regardless of list length.
