# ADR 001: Controlled, Uncontrolled & `$bindable` State Semantics

## Context

In React Base UI, a component tells controlled mode apart from uncontrolled mode by checking `prop !== undefined`, and controlled props are immutable from inside the child. In Svelte 5:

1. A child component cannot distinguish `open={x}` (one-way prop) from `bind:open={x}` (two-way bound prop).
2. Declaring `$bindable(fallback)` throws `props_invalid_value` at runtime if a caller passes `bind:open={undefinedVar}`.
3. Parent `$state` wraps objects and arrays in `Proxy` instances, so `===` between raw `items` entries and a `$state`-proxied `value` returns `false`.

## Decision

1. **No fallbacks on `$bindable()` state props:** Always declare `let { open = $bindable(), defaultOpen = false } = $props()`. Treat `undefined` as uncontrolled and resolve `default*` separately.
2. **Assign on non-canceled updates:** When a state transition occurs, create the full `BaseUIChangeEventDetails` (`reason`, `event`, `cancel`, `allowPropagation`, `isCanceled`, `isPropagationAllowed`, `trigger`), invoke `on*Change(next, details)`, and only update internal state **and** assign the bindable prop if `!details.isCanceled`.
3. **Locking state:** Document in `docs/DIFFERENCES.md` that preventing a transition uses `details.cancel()` or Svelte 5 function bindings (`bind:open={() => val, setter}`).
4. **Immutable array updates & proxy-safe equality:** Always create new array references on change. Default `isItemEqualToValue` unwraps `$state` proxies (comparing `$state.snapshot` / raw targets alongside `Object.is`).
