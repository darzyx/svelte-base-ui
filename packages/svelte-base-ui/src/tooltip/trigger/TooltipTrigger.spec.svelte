<script lang="ts">
  import { Tooltip } from '../index.js';
</script>

<!-- `props: any` will error -->
<Tooltip.Trigger>
  {#snippet render(props)}
    <button type="button" {...props}></button>
  {/snippet}
</Tooltip.Trigger>

<Tooltip.Trigger>
  {#snippet render(props)}
    <input {...props} />
  {/snippet}
</Tooltip.Trigger>
