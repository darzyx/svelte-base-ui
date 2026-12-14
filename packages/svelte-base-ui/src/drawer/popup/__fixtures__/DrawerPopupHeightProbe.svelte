<script lang="ts">
  import { useDrawerRootContext } from '../../DrawerContext.svelte.js';

  const drawer = useDrawerRootContext();
</script>

<output data-testid="popup-height">{drawer.popupHeight}</output>
<button type="button" onclick={() => drawer.onNestedFrontmostHeightChange(200)}>
  Report nested height
</button>
