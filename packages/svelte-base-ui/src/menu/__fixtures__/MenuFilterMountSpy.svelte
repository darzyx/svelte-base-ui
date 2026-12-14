<script lang="ts">
  let { onMount, text = 'No results' }: { onMount?: () => void; text?: string } = $props();

  $effect(() => {
    onMount?.();
  });
</script>

{text}
