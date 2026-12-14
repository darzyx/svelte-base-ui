# Context Menu

A menu that appears at the pointer on right click or touch long press.

## Usage

```svelte
<script lang="ts">
  import { ContextMenu } from 'svelte-base-ui/context-menu';
</script>

<ContextMenu.Root>
  <ContextMenu.Trigger class="canvas">Right-click anywhere here</ContextMenu.Trigger>
  <ContextMenu.Portal>
    <ContextMenu.Positioner>
      <ContextMenu.Popup>
        <ContextMenu.Item>Cut</ContextMenu.Item>
        <ContextMenu.Item>Copy</ContextMenu.Item>
        <ContextMenu.Item>Paste</ContextMenu.Item>
      </ContextMenu.Popup>
    </ContextMenu.Positioner>
  </ContextMenu.Portal>
</ContextMenu.Root>
```
