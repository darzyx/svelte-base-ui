<script lang="ts">
  import { expectType } from '../../test/expectType.js';
  import { Popover, type PopoverTriggerProps } from '../index.js';

  const numberPayloadHandle = Popover.createHandle<number>();

  function checkTrigger<Payload>(props: PopoverTriggerProps<Payload>): void {
    void props;
  }

  // @ts-expect-error - payload must match handle payload type
  checkTrigger({ handle: numberPayloadHandle, payload: 'invalid' });

  const triggerWithInvalidPayload: PopoverTriggerProps<number> = {
    handle: numberPayloadHandle,
    // @ts-expect-error - payload must match handle payload type
    payload: 'invalid',
  };
  void triggerWithInvalidPayload;
</script>

<Popover.Root handle={numberPayloadHandle}>
  <Popover.Portal />
</Popover.Root>

<Popover.Root handle={numberPayloadHandle}>
  {#snippet children({ payload })}
    {expectType<number | undefined, typeof payload>(payload)}
  {/snippet}
</Popover.Root>

<Popover.Trigger handle={numberPayloadHandle} payload={42} />
<Popover.Trigger handle={numberPayloadHandle} />
