<script lang="ts">
  import { expectType } from '../../test/expectType.js';
  import { Dialog } from '../index.js';

  const numberPayloadHandle = Dialog.createHandle<number>();

  function checkInvalidPayload() {
    Dialog.Trigger(null as any, {
      handle: numberPayloadHandle,
      // @ts-expect-error payload must match handle payload type
      payload: 'invalid',
    });
  }
  void checkInvalidPayload;
</script>

<Dialog.Root handle={numberPayloadHandle}>
  <Dialog.Portal />
</Dialog.Root>

<Dialog.Root handle={numberPayloadHandle}>
  {#snippet children({ payload })}
    {expectType<number | undefined, typeof payload>(payload)}
  {/snippet}
</Dialog.Root>

<Dialog.Trigger handle={numberPayloadHandle} payload={42} />
<Dialog.Trigger handle={numberPayloadHandle} />
