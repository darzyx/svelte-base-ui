<script lang="ts">
  import type { Component } from 'svelte';
  import { createAttachmentKey, type Attachment } from 'svelte/attachments';
  import { mergeClassNames } from '../../merge-props/index.js';

  export interface ConformanceHostProps {
    component: Component<any, any, any>;
    wrapper?: Component<any, any, any> | undefined;
    wrapperProps?: Record<string, any> | undefined;
    componentProps?: Record<string, any> | undefined;
    useRenderSnippet?: boolean | undefined;
    renderTag?: string | undefined;
    snippetClass?: string | undefined;
    userAttachment?: Attachment<HTMLElement> | undefined;
    onRef?: (el: HTMLElement | null) => void;
    onState?: (state: any) => void;
  }

  let {
    component: Target,
    wrapper: Wrapper,
    wrapperProps = {},
    componentProps = {},
    useRenderSnippet = false,
    renderTag = 'section',
    snippetClass,
    userAttachment,
    onRef,
    onState,
  }: ConformanceHostProps = $props();

  let boundRef = $state<HTMLElement | null | undefined>(undefined);

  const userAttachKey = createAttachmentKey();

  const effectiveProps = $derived.by(() => {
    if (!userAttachment) {
      return componentProps;
    }
    return {
      ...componentProps,
      [userAttachKey]: userAttachment,
    };
  });

  $effect(() => {
    onRef?.(boundRef ?? null);
  });
</script>

{#snippet customRender(props: Record<string, any>, state: any)}
  {@const _track = onState?.(state)}
  {@const mergedClass = snippetClass ? mergeClassNames(snippetClass, props.class) : props.class}
  {#if renderTag === 'input' || renderTag === 'img'}
    <svelte:element this={renderTag} data-custom-render="" {...props} class={mergedClass} />
  {:else}
    <svelte:element this={renderTag} data-custom-render="" {...props} class={mergedClass}>
      Custom Render
    </svelte:element>
  {/if}
{/snippet}

{#if Wrapper}
  <Wrapper {...wrapperProps}>
    {#if useRenderSnippet}
      <Target {...effectiveProps} bind:ref={boundRef} render={customRender} />
    {:else}
      <Target {...effectiveProps} bind:ref={boundRef} />
    {/if}
  </Wrapper>
{:else if useRenderSnippet}
  <Target {...effectiveProps} bind:ref={boundRef} render={customRender} />
{:else}
  <Target {...effectiveProps} bind:ref={boundRef} />
{/if}
