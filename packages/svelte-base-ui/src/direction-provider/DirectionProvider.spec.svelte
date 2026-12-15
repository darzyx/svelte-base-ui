<script lang="ts">
  import { expectType } from '../test/expectType.js';
  import { DirectionProvider } from './index.js';
  import type {
    useDirection,
    DirectionContextValue,
    DirectionProviderProps,
    TextDirection,
  } from './index.js';

  const direction = null as unknown as ReturnType<typeof useDirection>;

  expectType<DirectionContextValue, typeof direction>(direction);
  expectType<TextDirection, typeof direction.current>(direction.current);
  expectType<TextDirection, typeof direction.direction>(direction.direction);

  const props: DirectionProviderProps = {
    direction: 'rtl',
    children: sampleChildren,
  };

  expectType<TextDirection | undefined, typeof props.direction>(props.direction);

  function checkInvalidDirection() {
    DirectionProvider(null as any, {
      // @ts-expect-error invalid direction value
      direction: 'vertical',
    });
  }
  void checkInvalidDirection;
</script>

{#snippet sampleChildren()}
  <div></div>
{/snippet}

<DirectionProvider />
<DirectionProvider direction="ltr" />
<DirectionProvider direction="rtl" />
