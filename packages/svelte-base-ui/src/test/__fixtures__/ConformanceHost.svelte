<script lang="ts">
  import type { Component } from 'svelte';

  export interface ConformanceHostProps {
    component: Component<any, any, any>;
    wrapper?: Component<any, any, any> | undefined;
    wrapperProps?: Record<string, any> | undefined;
    componentProps?: Record<string, any> | undefined;
    useRenderSnippet?: boolean | undefined;
    renderTag?: string | undefined;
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
    onRef,
    onState,
  }: ConformanceHostProps = $props();

  let boundRef = $state<HTMLElement | null | undefined>(undefined);

  $effect(() => {
    onRef?.(boundRef ?? null);
  });
</script>

{#snippet customRender(props: Record<string, any>, state: any)}
  {@const _track = onState?.(state)}
  {#if renderTag === 'input' || renderTag === 'img'}
    <svelte:element this={renderTag} data-custom-render="" {...props} />
  {:else}
    <svelte:element this={renderTag} data-custom-render="" {...props}>
      Custom Render
    </svelte:element>
  {/if}
{/snippet}

{#if Wrapper}
  <Wrapper {...wrapperProps}>
    {#if useRenderSnippet}
      <Target {...componentProps} bind:ref={boundRef} render={customRender} />
    {:else}
      <Target {...componentProps} bind:ref={boundRef} />
    {/if}
  </Wrapper>
{:else if useRenderSnippet}
  <Target {...componentProps} bind:ref={boundRef} render={customRender} />
{:else}
  <Target {...componentProps} bind:ref={boundRef} />
{/if}
