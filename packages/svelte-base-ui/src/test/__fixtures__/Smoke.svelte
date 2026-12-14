<script lang="ts">
  let { label = 'svelte-base-ui' }: { label?: string } = $props();
  const id = $props.id();
</script>

<div {id} data-testid="smoke">{label}</div>
