<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import FloatingPortal from '../../floating/FloatingPortal.svelte';
  import { platform } from '../../utils/platform/index.js';
  import {
    numberFieldStateAttributesMapping,
    useNumberFieldContext,
  } from '../NumberFieldContext.svelte.js';
  import { useNumberFieldScrubAreaContext } from '../scrub-area/NumberFieldScrubAreaContext.svelte.js';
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
  const scrubArea = useNumberFieldScrubAreaContext();

  const shouldRender = $derived(
    scrubArea.isScrubbing &&
      !platform.engine.webkit &&
      !scrubArea.isTouchInput &&
      !scrubArea.isPointerLockDenied,
  );

  const cursorAttachment: Attachment<HTMLElement> = (node) => {
    const span = node as HTMLSpanElement;
    untrack(() => {
      scrubArea.scrubAreaCursorRef.current = span;
    });
    return () => {
      untrack(() => {
        if (scrubArea.scrubAreaCursorRef.current === span) {
          scrubArea.scrubAreaCursorRef.current = null;
        }
      });
    };
  };

  const renderProps = $derived([
    {
      role: 'presentation',
      style: {
        position: 'fixed',
        top: 0,
        left: 0,
        pointerEvents: 'none',
      },
    },
    restProps,
  ]);
</script>

{#if shouldRender}
  <FloatingPortal>
    <Render
      defaultTagName="span"
      {render}
      state={nf.state}
      stateAttributesMapping={numberFieldStateAttributesMapping}
      class={classProp}
      style={styleProp}
      bind:ref
      attachment={cursorAttachment}
      props={renderProps}
    >
      {@render children?.()}
    </Render>
  </FloatingPortal>
{/if}
