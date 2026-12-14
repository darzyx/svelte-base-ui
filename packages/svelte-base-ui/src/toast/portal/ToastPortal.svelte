<script lang="ts">
  import FloatingPortal from '../../floating/FloatingPortal.svelte';
  import type { ToastPortalProps } from '../types.js';

  let {
    container,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: ToastPortalProps = $props();
</script>

<FloatingPortal {container} class={classProp} style={styleProp} {render} bind:ref {...restProps}>
  {@render children?.()}
</FloatingPortal>
