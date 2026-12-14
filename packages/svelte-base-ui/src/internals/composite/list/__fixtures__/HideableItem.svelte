<script lang="ts">
  import { untrack } from 'svelte';
  import ListItem from './ListItem.svelte';

  interface Props {
    label: string;
    onRegisterHide: (hide: () => void) => void;
  }

  let { label, onRegisterHide }: Props = $props();

  let hidden = $state(false);
  untrack(() => onRegisterHide)(() => {
    hidden = true;
  });
</script>

{#if !hidden}
  <ListItem {label} />
{/if}
