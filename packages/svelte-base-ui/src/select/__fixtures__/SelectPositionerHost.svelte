<script lang="ts">
  import { Select } from '../index.js';

  let {
    mode = 'kept-mounted',
  }: {
    mode?: 'kept-mounted';
  } = $props();
</script>

{#if mode === 'kept-mounted'}
  <Select.Root defaultOpen>
    <Select.Trigger style={{ width: '72px', height: '36px' }}>Trigger</Select.Trigger>
    <Select.Portal>
      <Select.Positioner data-testid="positioner" alignItemWithTrigger={false}>
        <Select.Popup style={{ width: '52px', height: '24px' }}>Popup</Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{/if}
