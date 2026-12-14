<script lang="ts">
  import { useScrollAreaRootContext } from '../../ScrollAreaContext.svelte.js';

  let { onCommit }: { onCommit: () => void } = $props();

  const area = useScrollAreaRootContext();

  $effect(() => {
    void area.cornerWidth;
    void area.cornerHeight;
    void area.thumbWidth;
    void area.thumbHeight;
    void area.cornerHidden;
    onCommit();
  });
</script>
