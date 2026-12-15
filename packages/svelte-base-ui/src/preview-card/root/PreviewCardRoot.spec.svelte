<script lang="ts">
  import { expectType } from '../../test/expectType.js';
  import { PreviewCard, type PreviewCardTriggerProps } from '../index.js';

  const numberPayloadHandle = PreviewCard.createHandle<number>();

  function checkTrigger<Payload>(props: PreviewCardTriggerProps<Payload>): void {
    void props;
  }

  // @ts-expect-error - payload must match handle payload type
  checkTrigger({ handle: numberPayloadHandle, payload: 'invalid' });

  const triggerWithInvalidPayload: PreviewCardTriggerProps<number> = {
    handle: numberPayloadHandle,
    // @ts-expect-error - payload must match handle payload type
    payload: 'invalid',
  };
  void triggerWithInvalidPayload;
</script>

<PreviewCard.Root handle={numberPayloadHandle}>
  <PreviewCard.Portal />
</PreviewCard.Root>

<PreviewCard.Root handle={numberPayloadHandle}>
  {#snippet children({ payload })}
    {expectType<number | undefined, typeof payload>(payload)}
  {/snippet}
</PreviewCard.Root>

<PreviewCard.Trigger handle={numberPayloadHandle} payload={42} />
<PreviewCard.Trigger handle={numberPayloadHandle} />
