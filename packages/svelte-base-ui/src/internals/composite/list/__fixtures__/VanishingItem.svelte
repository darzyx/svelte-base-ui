<script lang="ts">
  import { createCompositeListItem } from '../index.js';

  // Starts with no element at all, so the item registers nothing until it renders one.
  let hidden = $state(true);

  const item = createCompositeListItem({
    label: () => (hidden ? 'hidden' : 'shown'),
  });
</script>

<button type="button" onclick={() => (hidden = !hidden)}>Toggle element</button>
{#if !hidden}
  <div {@attach item.attachment} data-testid="vanishing" data-index={item.index}>vanishing</div>
{/if}
