<script lang="ts">
  import { Collapsible } from '../../index.js';
  import { REASONS } from '../../../internals/reasons.js';
  import type { CollapsiblePanelState, CollapsibleRootChangeEventDetails } from '../../types.js';

  const PANEL_CONTENT = 'This is panel content';

  interface Props {
    scenario:
      | 'warn-hidden-until-found'
      | 'keep-mounted'
      | 'keep-mounted-external'
      | 'mounts-during-ending'
      | 'ssr-open-class'
      | 'ssr-open-inline'
      | 'transition-starting'
      | 'transition-closing'
      | 'transition-zero-size'
      | 'transition-removable'
      | 'transition-alignment'
      | 'transition-interrupt'
      | 'transition-open-anim-on-close'
      | 'transition-close-anim-on-reopen'
      | 'anim-initial-open'
      | 'anim-removable'
      | 'anim-close-reopen'
      | 'anim-closing-dims'
      | 'anim-open-only'
      | 'beforematch-anim-duration'
      | 'beforematch-transition-duration'
      | 'beforematch-no-motion'
      | 'beforematch-no-hidden-transition'
      | 'beforematch-canceled'
      | 'beforematch-expands'
      | 'beforematch-recollapse-transition'
      | 'beforematch-recollapse-keyframe'
      | 'beforematch-basic';
    onOpenChange?: (open: boolean, details: CollapsibleRootChangeEventDetails) => void;
    onRenderStatus?: (status: CollapsiblePanelState['transitionStatus']) => void;
    onPanelRef?: (el: HTMLDivElement | null) => void;
    onOpenChangeResolveAnim?: (open: boolean) => void;
  }

  let { scenario, onOpenChange, onRenderStatus, onPanelRef, onOpenChangeResolveAnim }: Props =
    $props();

  let controlledOpen = $state(false);
  let externalOpen = $state(false);
  let motionEnabled = $state(false);
  let recollapseOpen = $state(false);
  let rerenderTick = $state(0);
  let panelRef = $state<HTMLDivElement | null | undefined>(null);

  $effect(() => {
    onPanelRef?.(panelRef ?? null);
  });

  function trackStatus(status: CollapsiblePanelState['transitionStatus']): string {
    onRenderStatus?.(status);
    return '';
  }

  function trackOpen(open: boolean): string {
    onOpenChangeResolveAnim?.(open);
    return '';
  }
</script>

{#if scenario === 'warn-hidden-until-found'}
  <Collapsible.Root>
    <Collapsible.Panel hiddenUntilFound keepMounted={false}>
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'keep-mounted'}
  <Collapsible.Root
    open={controlledOpen}
    onOpenChange={(next) => {
      controlledOpen = next;
    }}
  >
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel keepMounted>{PANEL_CONTENT}</Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'keep-mounted-external'}
  <Collapsible.Root
    open={externalOpen}
    onOpenChange={(next) => {
      externalOpen = next;
    }}
  >
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel keepMounted>{PANEL_CONTENT}</Collapsible.Panel>
  </Collapsible.Root>
  <button type="button" onclick={() => (externalOpen = !externalOpen)}>toggle externally</button>
{:else if scenario === 'mounts-during-ending'}
  <Collapsible.Root defaultOpen>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel>
      {#snippet render(props, state)}
        {trackStatus(state.transitionStatus)}
        {#if state.open || state.transitionStatus === 'ending'}
          <div {...props}>{PANEL_CONTENT}</div>
        {/if}
      {/snippet}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'ssr-open-class'}
  <Collapsible.Root defaultOpen>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel class="animation-test-panel" data-testid="panel">
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'ssr-open-inline'}
  <Collapsible.Root defaultOpen>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel
      data-testid="panel"
      style={{
        animationDuration: '100ms',
        animationName: 'panel-slide-down',
        animationTimingFunction: 'linear',
      }}
    >
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'transition-starting'}
  <Collapsible.Root>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel class="transition-test-panel" data-testid="panel">
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'transition-closing'}
  <Collapsible.Root defaultOpen>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel class="transition-test-panel" data-testid="panel">
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'transition-zero-size'}
  <Collapsible.Root defaultOpen>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel class="zero-size-panel" data-testid="panel" />
  </Collapsible.Root>
{:else if scenario === 'transition-removable'}
  <Collapsible.Root defaultOpen {onOpenChange}>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel style={{ transition: 'height 100ms linear' }}>
      {#snippet render(props, state)}
        {#if state.open}
          <div {...props}>{PANEL_CONTENT}</div>
        {/if}
      {/snippet}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'transition-alignment'}
  <Collapsible.Root>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel
      class="mixed-motion-panel"
      data-testid="panel"
      keepMounted
      style={{ justifyContent: 'center' }}
    >
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'transition-interrupt'}
  <Collapsible.Root defaultOpen>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel class="interruptible-panel" data-testid="panel">
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'transition-open-anim-on-close'}
  <Collapsible.Root defaultOpen>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel bind:ref={panelRef} keepMounted style={{ transition: 'height 10s linear' }}>
      {#snippet render(props, state)}
        <div {...props}>
          {trackOpen(state.open)}
          {PANEL_CONTENT}
        </div>
      {/snippet}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'transition-close-anim-on-reopen'}
  <Collapsible.Root defaultOpen>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel bind:ref={panelRef} style={{ transition: 'height 10s linear' }}>
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'anim-initial-open'}
  <Collapsible.Root defaultOpen>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel class="animation-test-panel" data-testid="panel">
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'anim-removable'}
  <Collapsible.Root defaultOpen>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel class="removable-animation-panel" data-testid="panel">
      {#snippet render(props, state)}
        {#if state.open}
          <div {...props}>{PANEL_CONTENT}</div>
        {/if}
      {/snippet}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'anim-close-reopen'}
  <Collapsible.Root defaultOpen>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel class="animation-test-panel" data-testid="panel" keepMounted>
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'anim-closing-dims'}
  <Collapsible.Root defaultOpen>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel class="closing-animation-panel" data-testid="panel">
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'anim-open-only'}
  <Collapsible.Root defaultOpen>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel class="animation-test-panel" data-testid="panel" keepMounted>
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'beforematch-anim-duration'}
  <Collapsible.Root>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel
      class="animation-test-panel"
      data-testid="panel"
      hiddenUntilFound
      keepMounted
    >
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'beforematch-transition-duration'}
  <Collapsible.Root>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel
      class="transition-test-panel"
      data-testid="panel"
      hiddenUntilFound
      keepMounted
      style={{ transitionDuration: '123ms' }}
    >
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'beforematch-no-motion'}
  <button type="button" onclick={() => (motionEnabled = true)}>enable motion</button>
  <Collapsible.Root>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel
      class={motionEnabled ? 'transition-test-panel' : undefined}
      data-testid="panel"
      hiddenUntilFound
      keepMounted
      style={motionEnabled ? { transitionDuration: '123ms' } : undefined}
    >
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'beforematch-no-hidden-transition'}
  <Collapsible.Root>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel class="transition-test-panel" data-testid="panel" hiddenUntilFound>
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'beforematch-canceled'}
  <Collapsible.Root {onOpenChange}>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel
      class="transition-test-panel"
      data-testid="panel"
      hiddenUntilFound
      keepMounted
      style={{ transitionDuration: '123ms' }}
    >
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'beforematch-expands'}
  <Collapsible.Root>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel class="transition-test-panel" data-testid="panel" hiddenUntilFound>
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'beforematch-recollapse-transition'}
  <button type="button" onclick={() => (rerenderTick += 1)}>Rerender</button>
  <span data-tick={rerenderTick} style="display: none;"></span>
  <Collapsible.Root
    bind:open={() => recollapseOpen, () => {}}
    onOpenChange={(nextOpen, eventDetails) => {
      if (eventDetails.reason === REASONS.none) {
        return;
      }
      recollapseOpen = nextOpen;
    }}
  >
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel
      class="transition-test-panel"
      data-testid="panel"
      hiddenUntilFound
      style={{ transitionDuration: '123ms' }}
    >
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'beforematch-recollapse-keyframe'}
  <Collapsible.Root
    bind:open={() => recollapseOpen, () => {}}
    onOpenChange={(nextOpen, eventDetails) => {
      if (eventDetails.reason === REASONS.none) {
        return;
      }
      recollapseOpen = nextOpen;
    }}
  >
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel class="animation-test-panel" data-testid="panel" hiddenUntilFound>
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'beforematch-basic'}
  <Collapsible.Root defaultOpen={false} {onOpenChange}>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel hiddenUntilFound keepMounted>
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{/if}
