<script lang="ts">
  import { expectType } from '../../test/expectType.js';
  import { NumberField } from '../index.js';
</script>

<!-- `NumberField.Input` exposes the native `<input>` props in its `render` snippet. -->
<NumberField.Input>
  {#snippet render(props)}
    {@const _checkDisabled = expectType<boolean | null | undefined, typeof props.disabled>(
      props.disabled,
    )}
    {@const _checkReadonly = expectType<boolean | null | undefined, typeof props.readonly>(
      props.readonly,
    )}
    <input {...props} />
  {/snippet}
</NumberField.Input>
