<script lang="ts">
  import { Dialog } from '../../index.js';

  interface Props {
    scenario: 'missing-portal';
  }

  let { scenario }: Props = $props();
</script>

{#if scenario === 'missing-portal'}
  <Dialog.Root open>
    <Dialog.Viewport />
  </Dialog.Root>
{/if}
