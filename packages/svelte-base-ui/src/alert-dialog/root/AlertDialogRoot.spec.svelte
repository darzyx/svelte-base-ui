<script lang="ts">
  import { expectType } from '../../test/expectType.js';
  import { AlertDialog } from '../index.js';
  import { Dialog } from '../../dialog/index.js';

  const numberPayloadHandle = AlertDialog.createHandle<number>();
  const dialogHandle = Dialog.createHandle<number>();

  function checkNegativeCases() {
    AlertDialog.Trigger(null as any, {
      handle: numberPayloadHandle,
      // @ts-expect-error payload must match the handle payload type
      payload: 'invalid',
    });

    AlertDialog.Root(null as any, {
      // @ts-expect-error Dialog handles cannot be used for alert dialogs.
      handle: dialogHandle,
    });

    AlertDialog.Trigger(null as any, {
      // @ts-expect-error Dialog handles cannot be used for alert dialog triggers.
      handle: dialogHandle,
    });
  }
  void checkNegativeCases;
</script>

<AlertDialog.Root handle={numberPayloadHandle}>
  <AlertDialog.Portal />
</AlertDialog.Root>

<AlertDialog.Root handle={numberPayloadHandle}>
  {#snippet children({ payload })}
    {expectType<number | undefined, typeof payload>(payload)}
  {/snippet}
</AlertDialog.Root>

<AlertDialog.Trigger handle={numberPayloadHandle} payload={42} />
<AlertDialog.Trigger handle={numberPayloadHandle} />
