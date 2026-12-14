<script lang="ts">
  import { Collapsible } from '../../index.js';
  import type { CollapsibleRootChangeEventDetails } from '../../types.js';

  const PANEL_CONTENT = 'This is panel content';

  interface Props {
    scenario:
      | 'aria-default'
      | 'aria-manual-id'
      | 'aria-panel-remount'
      | 'disabled'
      | 'disabled-click'
      | 'event-details'
      | 'cancel-open'
      | 'cancel-close'
      | 'controlled-trigger'
      | 'controlled-locked'
      | 'controlled-external'
      | 'uncontrolled'
      | 'state-callbacks'
      | 'keyboard-disabled'
      | 'keyboard-toggle';
    panelMounted?: boolean;
    onOpenChange?: (open: boolean, details: CollapsibleRootChangeEventDetails) => void;
  }

  let { scenario, panelMounted = true, onOpenChange }: Props = $props();

  let controlledOpen = $state(false);
  let externalOpen = $state(false);
</script>

{#if scenario === 'aria-default'}
  <Collapsible.Root defaultOpen>
    <Collapsible.Trigger />
    <Collapsible.Panel data-testid="panel" />
  </Collapsible.Root>
{:else if scenario === 'aria-manual-id'}
  <Collapsible.Root defaultOpen>
    <Collapsible.Trigger />
    <Collapsible.Panel id="custom-panel-id" data-testid="panel" />
  </Collapsible.Root>
{:else if scenario === 'aria-panel-remount'}
  <Collapsible.Root defaultOpen>
    <Collapsible.Trigger />
    {#if panelMounted}
      <Collapsible.Panel data-testid="panel" />
    {/if}
  </Collapsible.Root>
{:else if scenario === 'disabled'}
  <Collapsible.Root disabled>
    <Collapsible.Trigger />
    <Collapsible.Panel data-testid="panel" />
  </Collapsible.Root>
{:else if scenario === 'disabled-click'}
  <Collapsible.Root disabled {onOpenChange}>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel>{PANEL_CONTENT}</Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'event-details'}
  <Collapsible.Root {onOpenChange}>
    <Collapsible.Trigger>Toggle</Collapsible.Trigger>
    <Collapsible.Panel>{PANEL_CONTENT}</Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'cancel-open'}
  <Collapsible.Root {onOpenChange}>
    <Collapsible.Trigger>Toggle</Collapsible.Trigger>
    <Collapsible.Panel>{PANEL_CONTENT}</Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'cancel-close'}
  <Collapsible.Root defaultOpen {onOpenChange}>
    <Collapsible.Trigger>Toggle</Collapsible.Trigger>
    <Collapsible.Panel>{PANEL_CONTENT}</Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'controlled-trigger'}
  <Collapsible.Root
    open={controlledOpen}
    onOpenChange={(next) => {
      controlledOpen = next;
    }}
  >
    <Collapsible.Trigger>trigger</Collapsible.Trigger>
    <Collapsible.Panel>{PANEL_CONTENT}</Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'controlled-locked'}
  <Collapsible.Root bind:open={() => false, () => {}} {onOpenChange}>
    <Collapsible.Trigger>trigger</Collapsible.Trigger>
    <Collapsible.Panel>{PANEL_CONTENT}</Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'controlled-external'}
  <Collapsible.Root open={externalOpen}>
    <Collapsible.Trigger>trigger</Collapsible.Trigger>
    <Collapsible.Panel>{PANEL_CONTENT}</Collapsible.Panel>
  </Collapsible.Root>
  <button type="button" onclick={() => (externalOpen = !externalOpen)}>toggle</button>
{:else if scenario === 'uncontrolled'}
  <Collapsible.Root defaultOpen={false}>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel>{PANEL_CONTENT}</Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'state-callbacks'}
  <Collapsible.Root
    data-testid="root"
    class={(state) => (state.open ? 'root-open' : 'root-closed')}
    style={(state) => ({ opacity: state.open ? 1 : 0.5 })}
  >
    <Collapsible.Trigger
      class={(state) => (state.open ? 'trigger-open' : 'trigger-closed')}
      style={(state) => ({ opacity: state.open ? 1 : 0.5 })}
    >
      Trigger
    </Collapsible.Trigger>
    <Collapsible.Panel
      keepMounted
      data-testid="panel"
      class={(state) => (state.open ? 'panel-open' : 'panel-closed')}
      style={(state) => ({ opacity: state.open ? 1 : 0.5 })}
    >
      {PANEL_CONTENT}
    </Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'keyboard-disabled'}
  <Collapsible.Root disabled {onOpenChange}>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel>{PANEL_CONTENT}</Collapsible.Panel>
  </Collapsible.Root>
{:else if scenario === 'keyboard-toggle'}
  <Collapsible.Root defaultOpen={false}>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
    <Collapsible.Panel>{PANEL_CONTENT}</Collapsible.Panel>
  </Collapsible.Root>
{/if}
