<script lang="ts">
  import { Popover, type PopoverHandle } from '../index.js';

  interface Props {
    handle?: PopoverHandle<string>;
    modal?: boolean | 'trap-focus';
    openOnHover?: boolean;
    delay?: number;
    closeDelay?: number;
  }

  let {
    handle = Popover.createHandle<string>(),
    modal = false,
    openOnHover = false,
    delay = 0,
    closeDelay = 0,
  }: Props = $props();
</script>

<div>
  <Popover.Trigger
    id="t1"
    {handle}
    payload="First Payload"
    {openOnHover}
    {delay}
    {closeDelay}
    data-testid="detached-t1"
  >
    Trigger 1
  </Popover.Trigger>
  <Popover.Trigger
    id="t2"
    {handle}
    payload="Second Payload"
    {openOnHover}
    {delay}
    {closeDelay}
    data-testid="detached-t2"
  >
    Trigger 2
  </Popover.Trigger>

  <Popover.Root {handle} {modal}>
    {#snippet children({ payload })}
      <Popover.Portal>
        <Popover.Backdrop data-testid="backdrop" />
        <Popover.Positioner data-testid="positioner">
          <Popover.Popup data-testid="popup">
            <Popover.Viewport data-testid="viewport">
              <span data-testid="payload">{payload ?? 'none'}</span>
            </Popover.Viewport>
            <Popover.Close data-testid="close">Close</Popover.Close>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    {/snippet}
  </Popover.Root>
</div>
