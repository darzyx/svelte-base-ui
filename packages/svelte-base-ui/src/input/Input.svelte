<script lang="ts" generics="El extends HTMLElement = HTMLElement">
  import { Field } from '../field/index.js';
  import type { InputProps } from './types.js';

  let {
    value = $bindable<string | number | readonly string[] | undefined>(),
    ref = $bindable<El | null | undefined>(),
    ...restProps
  }: InputProps<El> = $props();
</script>

<Field.Control bind:value bind:ref {...restProps} />
