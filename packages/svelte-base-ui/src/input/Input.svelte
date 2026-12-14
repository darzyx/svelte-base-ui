<script lang="ts">
  import { Field } from '../field/index.js';
  import type { InputProps } from './types.js';

  let {
    value = $bindable<string | number | readonly string[] | undefined>(),
    ref = $bindable<HTMLInputElement | null | undefined>(),
    ...restProps
  }: InputProps = $props();
</script>

<Field.Control bind:value bind:ref {...restProps} />
