# `Render` (`svelte-base-ui/use-render`)

The shared polymorphic rendering primitive used by every `svelte-base-ui` component.

- Renders `defaultTagName` or invokes the user's `render` snippet with `(props, state)`.
- Resolves `class` (`ClassValue | ((state) => ClassValue)`) to a `string`.
- Applies client-side inline styles per property so imperative styles are never clobbered.
- Merges `props` arrays/getters via `mergeProps`, attaches stable `ref` and `{@attach}` handlers, and maps `state` into `data-*` attributes.
