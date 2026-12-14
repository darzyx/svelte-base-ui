<script lang="ts">
  import { useComboboxRootContext } from '../../ComboboxContext.svelte.js';

  interface Props {
    which: 'active' | 'selected' | 'both';
  }

  let { which }: Props = $props();
  const store = useComboboxRootContext();
</script>

{#if which === 'active' || which === 'both'}
  <div data-testid="active-index">{String(store.activeIndex)}</div>
{/if}
{#if which === 'selected' || which === 'both'}
  <div data-testid="selected-index">{String(store.selectedIndex)}</div>
{/if}
