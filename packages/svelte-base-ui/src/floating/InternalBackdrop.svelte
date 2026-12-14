<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    cutout?: Element | null | undefined;
    ref?: HTMLDivElement | null | undefined;
  }

  let {
    cutout = null,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    style: styleProp,
    ...restProps
  }: Props = $props();

  const backdropStyle = $derived.by(() => {
    let clipPath = '';
    if (cutout) {
      const rect = cutout.getBoundingClientRect();
      clipPath = `clip-path: polygon(0% 0%,100% 0%,100% 100%,0% 100%,0% 0%,${rect.left}px ${rect.top}px,${rect.left}px ${rect.bottom}px,${rect.right}px ${rect.bottom}px,${rect.right}px ${rect.top}px,${rect.left}px ${rect.top}px);`;
    }
    const base = `position: fixed; inset: 0; user-select: none; -webkit-user-select: none; ${clipPath}`;
    return styleProp ? `${base} ${styleProp}` : base;
  });
</script>

<div
  bind:this={ref}
  role="presentation"
  data-base-ui-inert=""
  {...restProps}
  style={backdropStyle}
></div>
