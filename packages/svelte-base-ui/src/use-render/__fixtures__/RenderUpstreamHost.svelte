<script lang="ts">
  import Render from '../Render.svelte';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';

  let {
    defaultTagName,
    useRenderSnippet = false,
    snippetKind = 'span-preserve-class',
    state: componentState,
    stateAttributesMapping,
    class: classProp,
    elementProps = [],
    onRef1,
    onRef2,
  }: {
    defaultTagName?: string;
    useRenderSnippet?: boolean;
    snippetKind?: 'span-preserve-class' | 'span-basic';
    state?: Record<string, any>;
    stateAttributesMapping?: StateAttributesMapping<any>;
    class?: any;
    elementProps?: any[];
    onRef1?: (el: HTMLElement | null) => void;
    onRef2?: (el: HTMLElement | null) => void;
  } = $props();

  let boundRef = $state<HTMLElement | null | undefined>(null);

  $effect(() => {
    if (boundRef) {
      onRef1?.(boundRef);
    }
  });
</script>

{#snippet spanPreserveClass(renderProps: Record<string, any>)}
  <span {...renderProps} class={`my-span ${renderProps.class ?? ''}`}></span>
{/snippet}

{#snippet spanBasic(renderProps: Record<string, any>)}
  <span {...renderProps}></span>
{/snippet}

<Render
  defaultTagName={defaultTagName ?? 'div'}
  render={useRenderSnippet
    ? snippetKind === 'span-preserve-class'
      ? spanPreserveClass
      : spanBasic
    : undefined}
  state={componentState}
  {stateAttributesMapping}
  class={classProp}
  bind:ref={boundRef}
  onRef={(el) => onRef2?.(el)}
  props={elementProps}
/>
