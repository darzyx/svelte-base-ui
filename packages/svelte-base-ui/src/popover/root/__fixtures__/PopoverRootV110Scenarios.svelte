<script lang="ts">
  import { untrack } from 'svelte';
  import { Popover } from '../../index.js';
  import { Menu } from '../../../menu/index.js';
  import type { PopoverRootActions, PopoverRootChangeEventDetails } from '../../types.js';
  import PopoverUnmountOnCloseChild from './PopoverUnmountOnCloseChild.svelte';

  interface Props {
    scenario:
      | 'multiple-triggers-hover-click'
      | 'controlled-reopen-during-exit'
      | 'controlled-unmount-after-close'
      | 'controlled-child-unmount-on-close'
      | 'uncontrolled-child-pending-unmount'
      | 'declined-controlled-close-unmount'
      | 'outside-press-multiple-triggers'
      | 'closed-imperative-close'
      | 'async-prevent-unmount'
      | 'nested-menu-shared-container'
      | 'deferred-restore-focus'
      | 'exit-animation-tab-out';
    delay?: number;
    onOpenChange?: (open: boolean, details: PopoverRootChangeEventDetails) => void;
    onOpenChangeComplete?: (open: boolean) => void;
    onExpose?: (api: {
      setOpen?: (open: boolean) => void;
      getActions: () => PopoverRootActions | undefined;
    }) => void;
  }

  let {
    scenario,
    delay = 0,
    onOpenChange,
    onOpenChangeComplete,
    onExpose,
  }: Props = $props();

  let controlledOpen = $state(
    untrack(
      () =>
        scenario === 'controlled-child-unmount-on-close' ||
        scenario === 'declined-controlled-close-unmount',
    ),
  );
  let rootRef = $state<PopoverRootActions | undefined>(undefined);
  let dialogEl = $state<HTMLDialogElement | null>(null);
  let removedFocused = $state(false);
  let twoButtonRef = $state<HTMLButtonElement | null>(null);

  $effect(() => {
    onExpose?.({
      setOpen(next: boolean) {
        controlledOpen = next;
      },
      getActions: () => rootRef,
    });
  });

  $effect(() => {
    if (scenario === 'controlled-unmount-after-close' && !controlledOpen) {
      rootRef?.unmount();
    }
  });
</script>

{#if scenario === 'multiple-triggers-hover-click'}
  <Popover.Root {onOpenChange}>
    {#snippet children({ payload })}
      <Popover.Trigger payload="A" openOnHover {delay} closeDelay={0}>A</Popover.Trigger>
      <Popover.Trigger payload="B" openOnHover {delay} closeDelay={0}>B</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup>Details for {payload}</Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    {/snippet}
  </Popover.Root>
{:else if scenario === 'controlled-reopen-during-exit' || scenario === 'controlled-unmount-after-close'}
  <Popover.Root
    bind:this={rootRef}
    open={controlledOpen}
    onOpenChange={(next, details) => {
      onOpenChange?.(next, details);
      if (scenario === 'controlled-unmount-after-close' && !details.isCanceled) {
        controlledOpen = next;
      }
    }}
    {onOpenChangeComplete}
  >
    <Popover.Trigger>Trigger 1</Popover.Trigger>
    <Popover.Trigger>Trigger 2</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup data-testid="popup">Content</Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'controlled-child-unmount-on-close'}
  <button type="button" onclick={() => (controlledOpen = false)}>Close</button>
  <Popover.Root bind:this={rootRef} open={controlledOpen} {onOpenChangeComplete}>
    <Popover.Trigger>Toggle</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup data-testid="popup">
          {#snippet render(props, state)}
            <div {...props}>
              <PopoverUnmountOnCloseChild open={state.open} getActions={() => rootRef} />
              Content
            </div>
          {/snippet}
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'uncontrolled-child-pending-unmount'}
  <Popover.Root bind:this={rootRef} defaultOpen {onOpenChangeComplete}>
    <Popover.Trigger>Toggle</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup data-testid="popup">
          {#snippet render(props, state)}
            <div {...props}>
              <PopoverUnmountOnCloseChild open={state.open} getActions={() => rootRef} />
              Content
            </div>
          {/snippet}
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'declined-controlled-close-unmount'}
  <Popover.Root
    bind:this={rootRef}
    bind:open={() => true, () => {}}
    {onOpenChangeComplete}
    onOpenChange={(nextOpen, details) => {
      onOpenChange?.(nextOpen, details);
      if (!nextOpen) {
        details.preventUnmountOnClose();
        rootRef?.unmount();
      }
    }}
  >
    <Popover.Trigger>Toggle</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup data-testid="popup">Content</Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'outside-press-multiple-triggers'}
  <div>
    <button type="button">Outside</button>
    <Popover.Root {onOpenChange}>
      <Popover.Trigger>Trigger A</Popover.Trigger>
      <Popover.Trigger>Trigger B</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup>Content</Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  </div>
{:else if scenario === 'closed-imperative-close'}
  <Popover.Root bind:this={rootRef} {onOpenChange}>
    <Popover.Trigger openOnHover delay={200}>Trigger</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>Content</Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'async-prevent-unmount'}
  <Popover.Root bind:this={rootRef} defaultOpen {onOpenChange} {onOpenChangeComplete}>
    <Popover.Trigger>Toggle</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup data-testid="popup">Content</Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'nested-menu-shared-container'}
  <dialog open bind:this={dialogEl}>
    <button type="button">Before</button>
    <Popover.Root>
      <Popover.Trigger>Toggle</Popover.Trigger>
      <button type="button" data-testid="focus-target">Save</button>
      <Popover.Portal container={dialogEl ?? undefined}>
        <Popover.Positioner>
          <Popover.Popup data-testid="popover-popup">
            <Menu.Root>
              <Menu.Trigger>Open nested</Menu.Trigger>
              <Menu.Portal container={dialogEl ?? undefined}>
                <Menu.Positioner>
                  <Menu.Popup data-testid="menu-popup">
                    <Menu.Item data-testid="menu-item">Item</Menu.Item>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.Root>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
    <button type="button">After</button>
  </dialog>
{:else if scenario === 'deferred-restore-focus'}
  <div>
    <Popover.Root>
      <Popover.Trigger data-testid="reference">Toggle</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup data-testid="floating" initialFocus={() => twoButtonRef}>
            {#if !removedFocused}
              <button type="button" bind:this={twoButtonRef}>two</button>
            {/if}
            <button type="button">three</button>
            <button type="button" onclick={() => (removedFocused = true)}>remove</button>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  </div>
{:else if scenario === 'exit-animation-tab-out'}
  <div>
    <Popover.Root>
      <Popover.Trigger>Toggle</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup data-testid="popup" class="exit-anim-popup">
            <button type="button" data-testid="inside">Inside</button>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
    <button type="button" data-testid="after">After</button>
  </div>
{/if}
