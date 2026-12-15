<script lang="ts">
  import type { Snippet } from 'svelte';
  import { PreviewCard } from '../../index.js';
  import type { PreviewCardRootChangeEventDetails } from '../../types.js';

  interface Props {
    mode?:
      | 'wrapper'
      | 'outside-portal'
      | 'multiline-basic'
      | 'multiline-delayed'
      | 'multiline-scroll'
      | 'multiline-stay-anchored'
      | 'multiline-reentry-close-transition'
      | 'multiline-controlled-open'
      | 'multiline-controlled-reopen'
      | 'multiline-controlled-switch'
      | 'multiline-custom-anchor-clipped'
      | 'multiline-focus'
      | 'multiline-focus-clears-hover';
    onPositionUpdate?: () => void;
    children?: Snippet;
  }

  let { mode = 'wrapper', onPositionUpdate, children }: Props = $props();

  const triggerStyle = 'display: inline; line-height: 20px; pointer-events: none;';

  let open = $state(false);
  let triggerId = $state<string | null>(null);
  let triggerRef = $state<HTMLElement | null>(null);
  let portalContainer = $state<HTMLDivElement | null>(null);
</script>

{#if mode === 'wrapper'}
  <PreviewCard.Root open>
    <PreviewCard.Portal>
      {@render children?.()}
    </PreviewCard.Portal>
  </PreviewCard.Root>
{:else if mode === 'outside-portal'}
  <PreviewCard.Root open>
    <PreviewCard.Positioner />
  </PreviewCard.Root>
{:else if mode === 'multiline-basic'}
  <div style="width: 140px;">
    <PreviewCard.Root>
      <PreviewCard.Trigger delay={0} data-testid="trigger" style={triggerStyle}>
        This is a long text that will wrap across multiple lines in the trigger element
      </PreviewCard.Trigger>
      <PreviewCard.Portal>
        <PreviewCard.Positioner data-testid="positioner" side="bottom" sideOffset={5}>
          <PreviewCard.Popup style="width: 80px; height: 40px;">Preview Content</PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  </div>
{:else if mode === 'multiline-delayed'}
  <div style="width: 140px;">
    <PreviewCard.Root>
      <PreviewCard.Trigger delay={100} data-testid="trigger" style={triggerStyle}>
        This is a long text that will wrap across multiple lines in the trigger element
      </PreviewCard.Trigger>
      <PreviewCard.Portal>
        <PreviewCard.Positioner data-testid="positioner" side="bottom" sideOffset={5}>
          <PreviewCard.Popup style="width: 80px; height: 40px;">Preview Content</PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  </div>
{:else if mode === 'multiline-scroll'}
  <div>
    <div style="height: 1200px;"></div>
    <div style="width: 140px;">
      <PreviewCard.Root>
        <PreviewCard.Trigger delay={0} data-testid="trigger" style={triggerStyle}>
          This is a long text that will wrap across multiple lines in the trigger element
        </PreviewCard.Trigger>
        <PreviewCard.Portal>
          <PreviewCard.Positioner data-testid="positioner" side="bottom" sideOffset={5}>
            <PreviewCard.Popup style="width: 80px; height: 40px;">
              Preview Content
            </PreviewCard.Popup>
          </PreviewCard.Positioner>
        </PreviewCard.Portal>
      </PreviewCard.Root>
    </div>
    <div style="height: 1200px;"></div>
  </div>
{:else if mode === 'multiline-stay-anchored'}
  <div style="width: 140px;">
    <PreviewCard.Root>
      <PreviewCard.Trigger delay={0} data-testid="trigger" style={triggerStyle}>
        This is a long text that will wrap across multiple lines in the trigger element
      </PreviewCard.Trigger>
      <PreviewCard.Portal>
        <PreviewCard.Positioner
          data-testid="positioner"
          side="bottom"
          sideOffset={() => {
            onPositionUpdate?.();
            return 5;
          }}
        >
          <PreviewCard.Popup style="width: 80px; height: 40px;">Preview Content</PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  </div>
{:else if mode === 'multiline-reentry-close-transition'}
  {@html `<style>
    @keyframes preview-card-inline-reentry-close-transition {
      from { opacity: 1; }
      to { opacity: 0.01; }
    }
    [data-testid="popup"][data-ending-style] {
      animation: preview-card-inline-reentry-close-transition 1000ms linear forwards;
    }
  </style>`}
  <div style="width: 140px;">
    <PreviewCard.Root>
      <PreviewCard.Trigger delay={0} closeDelay={0} data-testid="trigger" style={triggerStyle}>
        This is a long text that will wrap across multiple lines in the trigger element
      </PreviewCard.Trigger>
      <PreviewCard.Portal>
        <PreviewCard.Positioner data-testid="positioner" side="bottom" sideOffset={5}>
          <PreviewCard.Popup data-testid="popup" style="width: 80px; height: 40px;">
            Preview Content
          </PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  </div>
{:else if mode === 'multiline-controlled-open'}
  <div style="width: 140px;">
    <PreviewCard.Root open>
      <PreviewCard.Trigger delay={0} data-testid="trigger" style={triggerStyle}>
        This is a long text that will wrap across multiple lines in the trigger element
      </PreviewCard.Trigger>
      <PreviewCard.Portal>
        <PreviewCard.Positioner data-testid="positioner" side="bottom" sideOffset={5}>
          <PreviewCard.Popup style="width: 80px; height: 40px;">Preview Content</PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  </div>
{:else if mode === 'multiline-controlled-reopen'}
  <div style="width: 140px;">
    <PreviewCard.Root
      {open}
      {triggerId}
      onOpenChange={(nextOpen: boolean, eventDetails: PreviewCardRootChangeEventDetails) => {
        open = nextOpen;
        triggerId = eventDetails.trigger?.id ?? null;
      }}
    >
      <PreviewCard.Trigger delay={0} data-testid="trigger" id="trigger" style={triggerStyle}>
        This is a long text that will wrap across multiple lines in the trigger element
      </PreviewCard.Trigger>
      <PreviewCard.Portal keepMounted>
        <PreviewCard.Positioner data-testid="positioner" side="bottom" sideOffset={5}>
          <PreviewCard.Popup style="width: 80px; height: 40px;">Preview Content</PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
    <button
      type="button"
      onclick={() => {
        triggerId = 'trigger';
        open = true;
      }}
    >
      Open
    </button>
    <button type="button" onclick={() => (open = false)}>Close</button>
  </div>
{:else if mode === 'multiline-controlled-switch'}
  <div>
    <PreviewCard.Root
      {open}
      {triggerId}
      onOpenChange={(nextOpen: boolean, eventDetails: PreviewCardRootChangeEventDetails) => {
        open = nextOpen;
        triggerId = eventDetails.trigger?.id ?? null;
      }}
    >
      <PreviewCard.Trigger
        href="#"
        id="trigger-1"
        data-testid="trigger-1"
        delay={0}
        style="display: inline; pointer-events: none;"
      >
        Trigger 1
      </PreviewCard.Trigger>
      <PreviewCard.Trigger
        href="#"
        id="trigger-2"
        data-testid="trigger-2"
        delay={0}
        style="display: inline; pointer-events: none;"
      >
        Trigger 2
      </PreviewCard.Trigger>
      <PreviewCard.Portal>
        <PreviewCard.Positioner data-testid="positioner" side="bottom" sideOffset={5}>
          <PreviewCard.Popup style="width: 80px; height: 40px;">Preview Content</PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
    <button
      type="button"
      onclick={() => {
        open = true;
        triggerId = 'trigger-2';
      }}
    >
      Switch
    </button>
  </div>
{:else if mode === 'multiline-custom-anchor-clipped'}
  <div>
    <div bind:this={portalContainer} data-testid="portal-container"></div>
    <PreviewCard.Root>
      <PreviewCard.Trigger
        bind:ref={triggerRef}
        href="#"
        delay={0}
        data-testid="trigger"
        style="pointer-events: none;"
      >
        Trigger
      </PreviewCard.Trigger>
      <PreviewCard.Portal keepMounted container={portalContainer}>
        <PreviewCard.Positioner
          anchor={triggerRef}
          collisionBoundary={{ x: 0, y: 0, width: 300, height: 120 }}
          collisionPadding={0}
          data-testid="positioner"
          side="bottom"
          sideOffset={5}
        >
          <PreviewCard.Popup style="width: 80px; height: 40px;">Preview Content</PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  </div>
{:else if mode === 'multiline-focus'}
  <div style="width: 140px; padding-top: 100px;">
    <PreviewCard.Root>
      <PreviewCard.Trigger delay={0} data-testid="trigger" tabindex={0} style={triggerStyle}>
        This is a long text that will wrap across multiple lines in the trigger element
      </PreviewCard.Trigger>
      <PreviewCard.Portal>
        <PreviewCard.Positioner data-testid="positioner" side="top" sideOffset={5}>
          <PreviewCard.Popup style="width: 80px; height: 40px;">Preview Content</PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  </div>
{:else if mode === 'multiline-focus-clears-hover'}
  <div style="width: 140px; padding-top: 100px;">
    <PreviewCard.Root
      bind:open={() => open, () => {}}
      bind:triggerId={() => triggerId, () => {}}
      onOpenChange={(nextOpen: boolean, eventDetails: PreviewCardRootChangeEventDetails) => {
        if (eventDetails.reason === 'trigger-focus') {
          open = nextOpen;
          triggerId = eventDetails.trigger?.id ?? null;
        }
      }}
    >
      <PreviewCard.Trigger
        delay={0}
        data-testid="trigger"
        id="trigger"
        tabindex={0}
        style={triggerStyle}
      >
        This is a long text that will wrap across multiple lines in the trigger element
      </PreviewCard.Trigger>
      <PreviewCard.Portal keepMounted>
        <PreviewCard.Positioner data-testid="positioner" side="top" sideOffset={5}>
          <PreviewCard.Popup style="width: 80px; height: 40px;">Preview Content</PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  </div>
{/if}
