<script lang="ts">
  import ListItem from './ListItem.svelte';

  interface Props {
    initialShown: boolean;
    buttonLabel: string;
  }

  let { initialShown, buttonLabel }: Props = $props();

  // Intentionally initialize local state from the prop once (mount vs unmount test).
  let showItem = $state(false);
  $effect.pre(() => {
    showItem = initialShown;
  });
</script>

<button type="button" onclick={() => (showItem = !initialShown)}>
  {buttonLabel}
</button>
{#if showItem}
  <ListItem label="nested" />
{/if}
