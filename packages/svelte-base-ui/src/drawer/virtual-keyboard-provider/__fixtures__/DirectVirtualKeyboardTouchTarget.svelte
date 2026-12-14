<script lang="ts">
  import { useDrawerVirtualKeyboardContext } from '../../DrawerContext.svelte.js';

  const virtualKeyboard = useDrawerVirtualKeyboardContext();
</script>

<input
  data-testid="input"
  type="text"
  ontouchstart={virtualKeyboard?.onTouchStart}
  ontouchend={virtualKeyboard?.onTouchEnd}
/>
