<script lang="ts">
  import { useScrollAreaRootContext } from '../../ScrollAreaContext.svelte.js';

  const area = useScrollAreaRootContext();
  area.setHiddenState({ x: false, y: false, corner: false });
</script>
