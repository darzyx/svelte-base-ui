<script lang="ts">
  import { createCompositeListItem } from '../index.js';

  let useButton = $state(false);
  const item = createCompositeListItem();
</script>

<button type="button" onclick={() => (useButton = true)}>Replace target</button>
{#if useButton}
  <button {@attach item.attachment} data-testid="item" type="button">item</button>
{:else}
  <div {@attach item.attachment} data-testid="item">item</div>
{/if}
