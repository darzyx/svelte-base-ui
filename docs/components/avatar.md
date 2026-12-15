# Avatar

Displays a user's profile image with automatic fallback and optional loading delay or `keepMounted` mode.

```svelte
<script lang="ts">
  import { Avatar } from 'svelte-base-ui/avatar';
</script>

<Avatar.Root>
  <Avatar.Image src="/avatar.jpg" alt="Jane Doe" />
  <Avatar.Fallback delay={200}>JD</Avatar.Fallback>
</Avatar.Root>
```

## Parts

- `Avatar.Root` (`<span>`)
- `Avatar.Image` (`<img>`) — `onLoadingStatusChange`, `keepMounted`
- `Avatar.Fallback` (`<span>`) — `delay` (ms, default `0`)

## Data Attributes

- `Avatar.Image`: `data-starting-style`, `data-ending-style`, `data-loading` / `data-error` (with `keepMounted`)
