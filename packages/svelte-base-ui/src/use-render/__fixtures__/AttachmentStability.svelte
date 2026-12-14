<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../index.js';

  export interface AttachmentStabilityProps {
    active?: boolean;
    onMount?: () => void;
    onCleanup?: () => void;
    onInternalClick?: () => void;
    preventInternal?: boolean;
    useSnippet?: boolean;
  }

  let {
    active = false,
    onMount,
    onCleanup,
    onInternalClick,
    preventInternal = false,
    useSnippet = false,
  }: AttachmentStabilityProps = $props();

  const stableAttachment: Attachment<HTMLButtonElement> = () => {
    untrack(() => onMount)?.();
    return () => {
      untrack(() => onCleanup)?.();
    };
  };

  const componentState = $derived({ active });
  const internalProps = $derived([
    {
      onclick: () => {
        onInternalClick?.();
      },
    },
  ]);
  const externalProps = $derived({
    'data-testid': 'target',
    onclick: (event: any) => {
      if (preventInternal) {
        event.preventBaseUIHandler();
      }
    },
  });
</script>

{#snippet customButton(props: Record<string, any>, s: { active: boolean })}
  <button {...props} data-snippet-active={String(s.active)}>Snippet</button>
{/snippet}

<Render
  defaultTagName="button"
  render={useSnippet ? customButton : undefined}
  state={componentState}
  class={(s) => (s.active ? 'is-active' : 'is-idle')}
  attachment={stableAttachment}
  {internalProps}
  {externalProps}
>
  Default
</Render>
