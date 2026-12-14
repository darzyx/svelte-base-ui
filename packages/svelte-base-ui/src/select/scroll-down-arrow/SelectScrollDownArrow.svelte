<script lang="ts">
  import SelectScrollArrow from '../scroll-arrow/SelectScrollArrow.svelte';
  import type { SelectScrollArrowProps } from '../types.js';

  let {
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectScrollArrowProps = $props();
</script>

<SelectScrollArrow direction="down" bind:ref {children} {...restProps} />
