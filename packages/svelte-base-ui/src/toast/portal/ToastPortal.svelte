<script lang="ts">
  import FloatingPortal from '../../floating/FloatingPortal.svelte';
  import type { ToastPortalProps } from '../types.js';

  let { container, class: classProp, style: styleProp, children }: ToastPortalProps = $props();
</script>

<FloatingPortal {container} class={classProp} style={styleProp}>
  {@render children?.()}
</FloatingPortal>
