<script lang="ts">
  import { Popover, type PopoverHandle } from '../../index.js';
  import type {
    PopoverPopupState,
    PopoverRootChangeEventDetails,
    PopoverRootProps,
    PopoverTriggerProps,
  } from '../../types.js';
  import OpenOnMountHelper from './OpenOnMountHelper.svelte';

  let {
    scenario,
    handle: handleProp,
    rootProps = {},
    triggerProps = {},
    showClose = false,
    onInactiveRender,
    onAttach,
    onDetach,
    onEndingInstant,
    onClosePendingInstant,
    onOpenedTriggerId,
    onOpenChange,
    onControls,
    switchDuration: _switchDuration = 120,
    exitDuration: _exitDuration = 250,
    commitDelay = 400,
    closeRequestedRef,
  }: {
    scenario:
      | 'open-on-mount'
      | 'hover-handoff'
      | 'swap-host-node'
      | 'consumer-attach-stable'
      | 'inactive-triggers'
      | 'prop-only-reopen'
      | 'virtual-click-after-touch'
      | 'programmatic-body-focus'
      | 'trigger-unmounts-while-open'
      | 'hover-detached-triggers'
      | 'prop-driven-close-after-switch'
      | 'late-controlled-close'
      | 'focus-guards-detached'
      | 'conditional-triggers-remount';
    handle?: PopoverHandle<any>;
    rootProps?: Omit<PopoverRootProps<any>, 'children'>;
    triggerProps?: Omit<PopoverTriggerProps<any>, 'children'>;
    showClose?: boolean;
    onInactiveRender?: () => void;
    onAttach?: (el: HTMLElement) => void;
    onDetach?: (el: HTMLElement) => void;
    onEndingInstant?: (instant: string | undefined) => void;
    onClosePendingInstant?: (instant: string | undefined) => void;
    onOpenedTriggerId?: (id: string | undefined) => void;
    onOpenChange?: (open: boolean, details: PopoverRootChangeEventDetails) => void;
    onControls?: (controls: {
      setOpen: (v: boolean) => void;
      setTriggerId?: (v: string | null) => void;
    }) => void;
    switchDuration?: number;
    exitDuration?: number;
    commitDelay?: number;
    closeRequestedRef?: { current: boolean };
  } = $props();

  const localHandle = Popover.createHandle<any>();
  const h = $derived(handleProp ?? localHandle);

  let nodeKey = $state('a');
  let controlledOpen = $state(false);
  let activeTrigger = $state<string | null>(null);
  let showTrigger = $state(true);
  let remountKey = $state(1);
  let showErrorDemo = $state(true);

  $effect(() => {
    onControls?.({
      setOpen: (v: boolean) => {
        controlledOpen = v;
      },
      setTriggerId: (v: string | null) => {
        activeTrigger = v;
      },
    });
  });

  const userAttachment = (node: HTMLElement) => {
    onAttach?.(node);
    return () => {
      onDetach?.(node);
    };
  };

  function trackInactive(state: { open: boolean; disabled: boolean }) {
    void state.open;
    void state.disabled;
    onInactiveRender?.();
    return '';
  }

  function trackPopupInstant(state: PopoverPopupState) {
    if (state.transitionStatus === 'ending') {
      onEndingInstant?.(state.instant);
    } else if (closeRequestedRef?.current) {
      onClosePendingInstant?.(state.instant);
    }
    return '';
  }
</script>

{#if scenario === 'open-on-mount'}
  <Popover.Root handle={h}>
    <Popover.Trigger id="trigger">Trigger</Popover.Trigger>
    <OpenOnMountHelper handle={h} triggerId="trigger" />
  </Popover.Root>
{:else if scenario === 'hover-handoff'}
  {#each [1, 2] as payload (payload)}
    <Popover.Trigger
      handle={h}
      id="trigger-{payload}"
      {payload}
      openOnHover
      delay={0}
      closeDelay={100}
    >
      Trigger {payload}
    </Popover.Trigger>
  {/each}
  <Popover.Root handle={h}>
    {#snippet children({ payload })}
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup data-testid="popup">{payload}</Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    {/snippet}
  </Popover.Root>
{:else if scenario === 'swap-host-node'}
  <button
    type="button"
    onclick={() => {
      nodeKey = 'b';
    }}
  >
    Swap node
  </button>
  <Popover.Trigger handle={h} id="trigger" payload={1}>
    {#snippet render(props)}
      {#key nodeKey}
        <button {...props}>Trigger</button>
      {/key}
    {/snippet}
  </Popover.Trigger>
  <Popover.Root handle={h}>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup data-testid="popup">Content</Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'consumer-attach-stable'}
  <Popover.Trigger handle={h} id="trigger">
    {#snippet render(props)}
      <button {...props} {@attach userAttachment}>Trigger</button>
    {/snippet}
  </Popover.Trigger>
  <Popover.Root handle={h}>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>Content</Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'inactive-triggers'}
  <div>
    <Popover.Trigger handle={h} id="trigger-1" {...triggerProps}>Trigger 1</Popover.Trigger>
    <Popover.Trigger handle={h} id="trigger-2" {...triggerProps}>Trigger 2</Popover.Trigger>
    <Popover.Trigger handle={h} id="trigger-3" {...triggerProps}>
      {#snippet render(props, state)}
        <button {...props} data-tracked={trackInactive(state)}>Trigger 3</button>
      {/snippet}
    </Popover.Trigger>
    <Popover.Root handle={h} {...rootProps}>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup data-testid="popup">
            Content
            {#if showClose}
              <Popover.Close>Close</Popover.Close>
            {/if}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  </div>
{:else if scenario === 'prop-only-reopen'}
  <div>
    <Popover.Trigger handle={h} id="trigger-1" openOnHover delay={0}>Trigger 1</Popover.Trigger>
    <Popover.Trigger handle={h} id="trigger-2">Trigger 2</Popover.Trigger>
    <Popover.Root
      handle={h}
      open={controlledOpen}
      onOpenChange={(nextOpen) => {
        controlledOpen = nextOpen;
      }}
    >
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup data-testid="popup">Content</Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  </div>
{:else if scenario === 'virtual-click-after-touch'}
  <button>Outside</button>
  <Popover.Trigger handle={h} id="trigger">Trigger</Popover.Trigger>
  <Popover.Root handle={h}>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup data-testid="popup">Content</Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'programmatic-body-focus'}
  <Popover.Root
    open={controlledOpen}
    triggerId={activeTrigger}
    onOpenChange={(nextOpen, details) => {
      activeTrigger = details.trigger?.id ?? null;
      controlledOpen = nextOpen;
    }}
  >
    <Popover.Trigger payload={1} id="trigger-1">Trigger 1</Popover.Trigger>
    <Popover.Trigger payload={2} id="trigger-2">Trigger 2</Popover.Trigger>

    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>
          <span data-testid="content">Content</span>
          <Popover.Close>Close</Popover.Close>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>

  <button
    onmousedown={(event) => event.preventDefault()}
    onclick={() => {
      controlledOpen = true;
      activeTrigger = 'trigger-2';
    }}
  >
    Open Trigger 2 without focus
  </button>
{:else if scenario === 'trigger-unmounts-while-open'}
  <button type="button">Focus fallback</button>

  <Popover.Root
    open={controlledOpen}
    onOpenChange={(nextOpen) => {
      if (nextOpen) {
        showTrigger = false;
      }
      controlledOpen = nextOpen;
    }}
  >
    {#if showTrigger}
      <Popover.Trigger onmousedown={(event) => event.preventDefault()}>
        Disappearing trigger
      </Popover.Trigger>
    {/if}

    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>
          <span data-testid="content">Content</span>
          <Popover.Close>Close</Popover.Close>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'hover-detached-triggers'}
  <div style="position: relative; width: 400px; height: 200px;">
    <Popover.Trigger
      handle={h}
      payload={1}
      openOnHover
      delay={0}
      style={{ position: 'absolute', top: 20, left: 20 }}
    >
      Trigger 1
    </Popover.Trigger>
    <Popover.Trigger
      handle={h}
      payload={2}
      openOnHover
      delay={0}
      style={{ position: 'absolute', top: 20, left: 220 }}
    >
      Trigger 2
    </Popover.Trigger>

    <Popover.Root handle={h}>
      {#snippet children({ payload })}
        <Popover.Portal>
          <Popover.Positioner data-testid="positioner" class="positioner">
            <Popover.Popup data-testid="popup" class="popup">
              {#snippet render(props, state)}
                <div {...props} data-tracked={trackPopupInstant(state)}>
                  <span data-testid="content">{payload}</span>
                  {#if showClose}
                    <Popover.Close>Close</Popover.Close>
                  {/if}
                </div>
              {/snippet}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      {/snippet}
    </Popover.Root>
  </div>
{:else if scenario === 'prop-driven-close-after-switch'}
  <div style="position: relative; width: 400px; height: 240px;">
    <Popover.Root
      bind:open={() => controlledOpen, () => {}}
      triggerId={activeTrigger}
      onOpenChange={(nextOpen, details) => {
        if (nextOpen) {
          activeTrigger = details.trigger?.id ?? null;
        }
        controlledOpen = nextOpen;
      }}
    >
      <Popover.Trigger id="t1" style={{ position: 'absolute', top: 80, left: 20 }}>
        Trigger 1
      </Popover.Trigger>
      <Popover.Trigger id="t2" style={{ position: 'absolute', top: 80, left: 220 }}>
        Trigger 2
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner data-testid="positioner" class="positioner">
          <Popover.Popup data-testid="popup" class="popup">
            {#snippet render(props, state)}
              <div {...props} data-tracked={trackPopupInstant(state)}>Content</div>
            {/snippet}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  </div>
{:else if scenario === 'late-controlled-close'}
  <div style="position: relative; width: 400px; height: 200px;">
    <Popover.Root
      bind:open={() => controlledOpen, () => {}}
      triggerId={activeTrigger}
      onOpenChange={(nextOpen, details) => {
        if (nextOpen) {
          onOpenedTriggerId?.(details.trigger?.id);
          activeTrigger = details.trigger?.id ?? null;
          controlledOpen = true;
          return;
        }
        if (closeRequestedRef) {
          closeRequestedRef.current = true;
        }
        setTimeout(() => {
          controlledOpen = false;
        }, commitDelay);
      }}
    >
      <Popover.Trigger
        payload={1}
        id="trigger-1"
        openOnHover
        delay={0}
        style={{ position: 'absolute', top: 20, left: 20 }}
      >
        Trigger 1
      </Popover.Trigger>
      <Popover.Trigger
        payload={2}
        id="trigger-2"
        openOnHover
        delay={0}
        style={{ position: 'absolute', top: 20, left: 220 }}
      >
        Trigger 2
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner data-testid="positioner" class="positioner">
          <Popover.Popup data-testid="popup" class="popup">
            {#snippet render(props, state)}
              <div {...props} data-tracked={trackPopupInstant(state)}>Content</div>
            {/snippet}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  </div>
{:else if scenario === 'focus-guards-detached'}
  <Popover.Trigger handle={h} id="trigger-1">Trigger 1</Popover.Trigger>
  <Popover.Trigger handle={h} id="trigger-2">Trigger 2</Popover.Trigger>
  <span>After</span>
  <Popover.Root handle={h} {onOpenChange}>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>
          Content
          <Popover.Close>Close</Popover.Close>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'conditional-triggers-remount'}
  {#key remountKey}
    <button
      onclick={() => {
        showErrorDemo = !showErrorDemo;
        remountKey += 1;
      }}
    >
      Toggle
    </button>
    <div
      style="display: flex; flex-direction: column; align-items: flex-start; gap: 48px; margin: 50px;"
    >
      <Popover.Trigger handle={h} id="trigger-0">Trigger 0</Popover.Trigger>
      {#if showErrorDemo}
        <Popover.Trigger handle={h} id="trigger-1">Trigger 1</Popover.Trigger>
      {/if}
    </div>

    <Popover.Root handle={h} triggerId="trigger-0" open>
      <Popover.Portal>
        <Popover.Positioner data-testid="positioner" sideOffset={4} align="start">
          <Popover.Popup>Content</Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  {/key}
{/if}
