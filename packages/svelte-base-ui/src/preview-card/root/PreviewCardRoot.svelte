<script lang="ts" generics="Payload = unknown">
  import { FloatingTree } from '../../floating/index.js';
  import { usePreviewCardRootContext } from './PreviewCardContext.svelte.js';
  import PreviewCardRootInner from './PreviewCardRootInner.svelte';
  import type { PreviewCardRootProps } from '../types.js';

  let {
    open = $bindable<boolean | undefined>(),
    defaultOpen = false,
    onOpenChange,
    onOpenChangeComplete,
    handle,
    triggerId = $bindable<string | null | undefined>(),
    defaultTriggerId = null,
    children,
  }: PreviewCardRootProps<Payload> = $props();

  const existingRoot = usePreviewCardRootContext(true);

  let inner: { close: () => void; unmount: () => void } | undefined = $state(undefined);

  export function close(): void {
    inner?.close();
  }

  export function unmount(): void {
    inner?.unmount();
  }
</script>

{#if existingRoot}
  <PreviewCardRootInner
    bind:this={inner}
    bind:open
    {defaultOpen}
    {onOpenChange}
    {onOpenChangeComplete}
    {handle}
    bind:triggerId
    {defaultTriggerId}
    {children}
  />
{:else}
  <FloatingTree>
    <PreviewCardRootInner
      bind:this={inner}
      bind:open
      {defaultOpen}
      {onOpenChange}
      {onOpenChangeComplete}
      {handle}
      bind:triggerId
      {defaultTriggerId}
      {children}
    />
  </FloatingTree>
{/if}
