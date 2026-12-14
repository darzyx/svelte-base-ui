<script lang="ts">
  import { Tooltip } from '../index.js';

  let {
    delay = 300,
    closeDelay = 0,
    timeout = 400,
    disabled = false,
  }: {
    delay?: number;
    closeDelay?: number;
    timeout?: number;
    disabled?: boolean;
  } = $props();
</script>

<Tooltip.Provider {delay} {closeDelay} {timeout}>
  <Tooltip.Root {disabled}>
    <Tooltip.Trigger data-testid="tt-1">One</Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup data-testid="tt-popup-1">Tip 1</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
  <Tooltip.Root>
    <Tooltip.Trigger data-testid="tt-2">Two</Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup data-testid="tt-popup-2">Tip 2</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
</Tooltip.Provider>
