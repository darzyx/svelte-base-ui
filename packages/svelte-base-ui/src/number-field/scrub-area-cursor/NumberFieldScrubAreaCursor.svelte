<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import FloatingPortal from '../../floating/FloatingPortal.svelte';
  import {
    numberFieldStateAttributesMapping,
    useNumberFieldContext,
  } from '../NumberFieldContext.svelte.js';
  import type { NumberFieldScrubAreaCursorProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLSpanElement | null | undefined>(),
    children,
    ...restProps
  }: NumberFieldScrubAreaCursorProps = $props();

  const nf = useNumberFieldContext();

  const renderProps = $derived([
    {
      role: 'presentation',
      style: {
        position: 'fixed',
        top: 0,
        left: 0,
        pointerEvents: 'none',
        transform: nf.scrubCursorPosition
          ? `translate3d(${nf.scrubCursorPosition.x}px, ${nf.scrubCursorPosition.y}px, 0)`
          : undefined,
      },
    },
    restProps,
  ]);
</script>

{#if nf.isScrubbing}
  <FloatingPortal>
    <Render
      defaultTagName="span"
      {render}
      state={nf.state}
      stateAttributesMapping={numberFieldStateAttributesMapping}
      class={classProp}
      style={styleProp}
      bind:ref
      props={renderProps}
    >
      {@render children?.()}
    </Render>
  </FloatingPortal>
{/if}
