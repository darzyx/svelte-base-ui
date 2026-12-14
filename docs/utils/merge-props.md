# `mergeProps`

Merges multiple Svelte prop objects and prop-getter functions from left to right while:

- Chaining DOM event handlers right-to-left with `event.preventBaseUIHandler()` support.
- Combining `class` (`ClassValue`) and `style` (string or `StyleProperties`).
- Preserving Svelte 5 `Symbol` attachment keys created via `createAttachmentKey()`.

```ts
import { mergeProps } from 'svelte-base-ui/merge-props';

const props = mergeProps(internalProps, userProps, getButtonProps);
```
