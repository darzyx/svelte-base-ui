<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import { expectType } from '../../test/expectType.js';
  import { OTPField } from '../index.js';

  // @ts-expect-error - slot order is inferred from render order
  const noExplicitIndexSupport: ComponentProps<typeof OTPField.Input> = { index: 0 };
  void noExplicitIndexSupport;
</script>

<!-- `OTPField.Input` exposes the native `<input>` props in its `render` snippet. -->
<OTPField.Input>
  {#snippet render(props)}
    {expectType<boolean | null | undefined, typeof props.disabled>(props.disabled)}
    {expectType<boolean | null | undefined, typeof props.readonly>(props.readonly)}
    <input {...props} />
  {/snippet}
</OTPField.Input>
