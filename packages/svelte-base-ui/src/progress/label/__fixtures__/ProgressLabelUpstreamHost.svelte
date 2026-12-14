<script lang="ts">
  import { Progress } from '../../index.js';

  let labelId = $state('label-a');
  let showLabel = $state(true);
</script>

<Progress.Root value={40}>
  {#if showLabel}
    <Progress.Label id={labelId}>Upload progress</Progress.Label>
  {/if}
</Progress.Root>
<button type="button" onclick={() => (labelId = 'label-b')}>Change id</button>
<button type="button" onclick={() => (showLabel = false)}>Remove label</button>
