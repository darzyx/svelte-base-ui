<script lang="ts">
  import { PreviewCard } from '../../index.js';
  import type { PreviewCardHandle } from '../../store/PreviewCardHandle.js';
  import type { PreviewCardRootChangeEventDetails } from '../../types.js';

  interface Props {
    scenario:
      | 'bystander'
      | 'default-open-trigger-after-root'
      | 'contained-hover-immediate'
      | 'contained-escape-focus-other'
      | 'contained-focus-immediate'
      | 'contained-unmount-active'
      | 'detached-keep-mounted-reposition'
      | 'detached-unmount-active'
      | 'detached-close-transition-a-to-b'
      | 'detached-close-transition-same-trigger';
    handle?: PreviewCardHandle<any>;
    onBystanderState?: (open: boolean) => void;
    onOpenChange?: (open: boolean, details: PreviewCardRootChangeEventDetails) => void;
    showFirstTrigger?: boolean;
    animDurationMs?: number;
    openDelay?: number;
  }

  let {
    scenario,
    handle: handleProp,
    onBystanderState,
    onOpenChange,
    showFirstTrigger = true,
    animDurationMs = 80,
    openDelay = 600,
  }: Props = $props();

  const localHandle = PreviewCard.createHandle<number>();
  const activeHandle = $derived(handleProp ?? localHandle);
</script>

{#if scenario === 'bystander'}
  <div>
    <PreviewCard.Trigger handle={activeHandle} id="trigger-1" href="#" delay={0} closeDelay={0}>
      Trigger 1
    </PreviewCard.Trigger>
    <PreviewCard.Trigger handle={activeHandle} id="trigger-2" href="#" delay={0} closeDelay={0}>
      Trigger 2
    </PreviewCard.Trigger>
    <PreviewCard.Trigger
      handle={activeHandle}
      id="trigger-3"
      class={(state) => {
        onBystanderState?.(state.open);
        return '';
      }}
    >
      Trigger 3
    </PreviewCard.Trigger>
    <PreviewCard.Root handle={activeHandle}>
      <PreviewCard.Portal>
        <PreviewCard.Positioner>
          <PreviewCard.Popup data-testid="popup">Content</PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  </div>
{:else if scenario === 'default-open-trigger-after-root'}
  <PreviewCard.Root handle={activeHandle} defaultOpen defaultTriggerId="trigger" {onOpenChange}>
    <PreviewCard.Portal>
      <PreviewCard.Positioner>
        <PreviewCard.Popup data-testid="default-open-content">Content</PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  </PreviewCard.Root>
  <PreviewCard.Trigger handle={activeHandle} id="trigger" href="#">Trigger</PreviewCard.Trigger>
{:else if scenario === 'contained-hover-immediate'}
  <div style="padding: 60px; display: flex; gap: 40px;">
    <PreviewCard.Root>
      {#snippet children({ payload })}
        <PreviewCard.Trigger href="#" delay={0} payload={1}>Trigger 1</PreviewCard.Trigger>
        <PreviewCard.Trigger href="#" delay={2000} payload={2}>Trigger 2</PreviewCard.Trigger>
        <PreviewCard.Portal>
          <PreviewCard.Positioner>
            <PreviewCard.Popup data-testid="popup">Content: {payload}</PreviewCard.Popup>
          </PreviewCard.Positioner>
        </PreviewCard.Portal>
      {/snippet}
    </PreviewCard.Root>
  </div>
{:else if scenario === 'contained-escape-focus-other'}
  <div style="padding: 60px; display: flex; gap: 40px;">
    <PreviewCard.Root>
      <PreviewCard.Trigger href="#" delay={0}>Trigger 1</PreviewCard.Trigger>
      <PreviewCard.Trigger href="#" delay={0}>Trigger 2</PreviewCard.Trigger>
      <PreviewCard.Portal>
        <PreviewCard.Positioner>
          <PreviewCard.Popup data-testid="popup">Content</PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  </div>
{:else if scenario === 'contained-focus-immediate'}
  <div style="padding: 60px; display: flex; gap: 40px;">
    <PreviewCard.Root>
      {#snippet children({ payload })}
        <PreviewCard.Trigger href="#" payload={1} delay={0}>Trigger 1</PreviewCard.Trigger>
        <PreviewCard.Trigger href="#" payload={2} delay={2000}>Trigger 2</PreviewCard.Trigger>
        <PreviewCard.Portal>
          <PreviewCard.Positioner>
            <PreviewCard.Popup>
              <span data-testid="content">{payload}</span>
            </PreviewCard.Popup>
          </PreviewCard.Positioner>
        </PreviewCard.Portal>
      {/snippet}
    </PreviewCard.Root>
  </div>
{:else if scenario === 'contained-unmount-active'}
  <div style="padding: 50px;">
    <PreviewCard.Root defaultOpen defaultTriggerId="trigger-1" {onOpenChange}>
      {#snippet children({ payload })}
        <div style="display: flex; gap: 120px;">
          {#if showFirstTrigger}
            <PreviewCard.Trigger href="#" id="trigger-1" payload={1} delay={0}>
              Trigger 1
            </PreviewCard.Trigger>
          {/if}
          <PreviewCard.Trigger href="#" id="trigger-2" payload={2} delay={0}>
            Trigger 2
          </PreviewCard.Trigger>
        </div>
        <PreviewCard.Portal>
          <PreviewCard.Positioner side="bottom" align="start">
            <PreviewCard.Popup>
              <span data-testid="content">{payload}</span>
            </PreviewCard.Popup>
          </PreviewCard.Positioner>
        </PreviewCard.Portal>
      {/snippet}
    </PreviewCard.Root>
  </div>
{:else if scenario === 'detached-keep-mounted-reposition'}
  <div style="margin: 50px; display: flex; gap: 80px;">
    <PreviewCard.Trigger href="#" handle={activeHandle} delay={0} closeDelay={0}>
      Trigger 1
    </PreviewCard.Trigger>
    <PreviewCard.Trigger href="#" handle={activeHandle} delay={0} closeDelay={0}>
      Trigger 2
    </PreviewCard.Trigger>
    <PreviewCard.Root handle={activeHandle}>
      <PreviewCard.Portal keepMounted>
        <PreviewCard.Positioner data-testid="positioner" side="bottom" align="start">
          <PreviewCard.Popup>Content</PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  </div>
{:else if scenario === 'detached-unmount-active'}
  <div style="padding: 50px;">
    <div style="display: flex; gap: 120px;">
      {#if showFirstTrigger}
        <PreviewCard.Trigger href="#" handle={activeHandle} id="trigger-1" payload={1} delay={0}>
          Trigger 1
        </PreviewCard.Trigger>
      {/if}
      <PreviewCard.Trigger href="#" handle={activeHandle} id="trigger-2" payload={2} delay={0}>
        Trigger 2
      </PreviewCard.Trigger>
    </div>
    <PreviewCard.Root handle={activeHandle} defaultOpen defaultTriggerId="trigger-1">
      {#snippet children({ payload })}
        <PreviewCard.Portal>
          <PreviewCard.Positioner side="bottom" align="start">
            <PreviewCard.Popup>
              <span data-testid="content">{payload}</span>
            </PreviewCard.Popup>
          </PreviewCard.Positioner>
        </PreviewCard.Portal>
      {/snippet}
    </PreviewCard.Root>
  </div>
{:else if scenario === 'detached-close-transition-a-to-b'}
  {@html `<style>
    @keyframes pc-a-to-b-close {
      from { opacity: 1; }
      to { opacity: 0.01; }
    }
    [data-testid="popup"][data-ending-style] {
      animation: pc-a-to-b-close ${animDurationMs}ms linear forwards;
    }
  </style>`}
  <div style="padding: 60px; display: flex; gap: 40px;">
    <PreviewCard.Trigger href="#" handle={activeHandle} payload={1} delay={0} closeDelay={0}>
      Trigger 1
    </PreviewCard.Trigger>
    <PreviewCard.Trigger
      href="#"
      handle={activeHandle}
      payload={2}
      delay={openDelay}
      closeDelay={0}
    >
      Trigger 2
    </PreviewCard.Trigger>
    <PreviewCard.Root handle={activeHandle}>
      {#snippet children({ payload })}
        <PreviewCard.Portal keepMounted>
          <PreviewCard.Positioner>
            <PreviewCard.Popup data-testid="popup">
              <span data-testid="content">{payload}</span>
            </PreviewCard.Popup>
          </PreviewCard.Positioner>
        </PreviewCard.Portal>
      {/snippet}
    </PreviewCard.Root>
  </div>
{:else if scenario === 'detached-close-transition-same-trigger'}
  {@html `<style>
    @keyframes pc-same-close {
      from { opacity: 1; }
      to { opacity: 0.01; }
    }
    [data-testid="popup"][data-ending-style] {
      animation: pc-same-close ${animDurationMs}ms linear forwards;
    }
  </style>`}
  <div style="padding: 60px;">
    <PreviewCard.Trigger
      href="#"
      handle={activeHandle}
      payload={1}
      delay={openDelay}
      closeDelay={0}
    >
      Trigger 1
    </PreviewCard.Trigger>
    <PreviewCard.Root handle={activeHandle}>
      {#snippet children({ payload })}
        <PreviewCard.Portal keepMounted>
          <PreviewCard.Positioner>
            <PreviewCard.Popup data-testid="popup">
              <span data-testid="content">{payload}</span>
            </PreviewCard.Popup>
          </PreviewCard.Positioner>
        </PreviewCard.Portal>
      {/snippet}
    </PreviewCard.Root>
  </div>
{/if}
