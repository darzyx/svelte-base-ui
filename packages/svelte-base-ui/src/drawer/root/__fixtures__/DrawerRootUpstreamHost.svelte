<script lang="ts">
  import { untrack } from 'svelte';
  import { Drawer } from '../../index.js';
  import { REASONS } from '../../../internals/reasons.js';
  import type {
    DrawerRootChangeEventDetails,
    DrawerSnapPoint,
    DrawerSnapPointChangeEventDetails,
    DrawerSwipeDirection,
  } from '../../types.js';
  import DrawerRootProbes from './DrawerRootProbes.svelte';
  import DrawerNestedSwipeSubscriber from './DrawerNestedSwipeSubscriber.svelte';
  import DrawerProviderPhaseProbe from './DrawerProviderPhaseProbe.svelte';

  let {
    mode,
    onOpenChange,
    onSnapPointChange,
    handle,
    bystander,
    onProgressChange,
    showDrawer = true,
    rootOpen,
    rootDefaultOpen,
    onMountSetOpen,
    onTeardownRemove,
    onMountPassive,
    onTeardownPassive,
    initialSnapPoint = '100px',
    keepMounted = false,
    rejectClose = false,
    snapToSequentialPoints = false,
    swipeDirection = 'down',
    controlled = false,
  }: {
    mode:
      | 'borrowed-attrs'
      | 'size-threshold'
      | 'detached-triggers'
      | 'bystander-rerender'
      | 'imperative-handle'
      | 'handle-remount'
      | 'aria-controls'
      | 'snap-reset'
      | 'default-snap-reset'
      | 'snap-details'
      | 'canceled-close-snap'
      | 'canceled-snap-change'
      | 'nested-progress'
      | 'missing-context'
      | 'provider-phase'
      | 'canceled-swipe'
      | 'controlled-always-open'
      | 'controlled-swipe-snap'
      | 'canceled-swipe-snap'
      | 'snap-overshoot'
      | 'snap-swipe'
      | 'snap-sequential-skip'
      | 'snap-gesture'
      | 'uncontrolled-slow'
      | 'close-watcher'
      | 'close-watcher-stepped';
    onOpenChange?: (open: boolean, details: DrawerRootChangeEventDetails) => void;
    onSnapPointChange?: (
      snapPoint: DrawerSnapPoint | null,
      details: DrawerSnapPointChangeEventDetails,
    ) => void;
    handle?: any;
    bystander?: { renders: number };
    onProgressChange?: () => void;
    showDrawer?: boolean;
    rootOpen?: boolean;
    rootDefaultOpen?: boolean;
    onMountSetOpen?: () => void;
    onTeardownRemove?: () => void;
    onMountPassive?: () => void;
    onTeardownPassive?: () => void;
    initialSnapPoint?: DrawerSnapPoint | null;
    keepMounted?: boolean;
    rejectClose?: boolean;
    snapToSequentialPoints?: boolean;
    swipeDirection?: DrawerSwipeDirection;
    controlled?: boolean;
  } = $props();

  const snapPoints: DrawerSnapPoint[] = ['100px', '300px', 1];

  let open = $state(true);
  let mounted = $state(true);
  let snapPoint = $state<DrawerSnapPoint | null>(
    untrack(() =>
      mode === 'snap-reset' || mode === 'snap-details' || mode === 'canceled-close-snap'
        ? snapPoints[2]!
        : mode === 'controlled-swipe-snap'
          ? snapPoints[1]!
          : mode === 'snap-gesture'
            ? initialSnapPoint
            : snapPoints[0]!,
    ),
  );
  let step = $state(2);
</script>

{#if mode === 'borrowed-attrs'}
  <Drawer.Root modal={false}>
    <Drawer.Trigger>Open</Drawer.Trigger>
    <Drawer.Trigger disabled>Disabled</Drawer.Trigger>
    <Drawer.Close disabled>Close</Drawer.Close>
  </Drawer.Root>
{:else if mode === 'size-threshold'}
  <Drawer.Root
    bind:open
    onOpenChange={(nextOpen, details) => {
      open = nextOpen;
      onOpenChange?.(nextOpen, details);
    }}
    swipeDirection="right"
  >
    <Drawer.Portal>
      <Drawer.Viewport data-testid="viewport">
        <Drawer.Popup data-testid="popup">Drawer</Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'detached-triggers'}
  <div>
    <Drawer.Trigger {handle} payload={1}>Trigger 1</Drawer.Trigger>
    <Drawer.Trigger {handle} payload={2}>Trigger 2</Drawer.Trigger>
    <Drawer.Root {handle}>
      {#snippet children({ payload })}
        <Drawer.Portal>
          <Drawer.Viewport>
            <Drawer.Popup>
              <span data-testid="payload">{payload}</span>
              <Drawer.Close>Close</Drawer.Close>
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      {/snippet}
    </Drawer.Root>
  </div>
{:else if mode === 'bystander-rerender'}
  <div>
    <Drawer.Trigger {handle}>Trigger 1</Drawer.Trigger>
    <Drawer.Trigger {handle}>
      {#snippet render(props)}
        {(() => {
          if (bystander) bystander.renders += 1;
          return '';
        })()}
        <button {...props}>Trigger 2</button>
      {/snippet}
    </Drawer.Trigger>
    <Drawer.Root {handle}>
      <Drawer.Portal>
        <Drawer.Viewport>
          <Drawer.Popup data-testid="popup">
            <Drawer.Close>Close</Drawer.Close>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  </div>
{:else if mode === 'imperative-handle'}
  <div>
    <Drawer.Trigger {handle} id="trigger-1" payload={1}>Trigger 1</Drawer.Trigger>
    <Drawer.Trigger {handle} id="trigger-2" payload={2}>Trigger 2</Drawer.Trigger>
    <Drawer.Root {handle}>
      {#snippet children({ payload })}
        <Drawer.Portal>
          <Drawer.Viewport>
            <Drawer.Popup data-testid="content">{payload}</Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      {/snippet}
    </Drawer.Root>
  </div>
{:else if mode === 'handle-remount'}
  <Drawer.Trigger {handle} id="trigger" payload={1}>Trigger</Drawer.Trigger>
  {#if !mounted}
    <button type="button" onclick={() => (mounted = true)}>Remount root</button>
  {/if}
  {#if mounted}
    <Drawer.Root {handle}>
      {#snippet children({ payload })}
        <span data-testid="payload">{payload ?? 'No payload'}</span>
        <Drawer.Portal>
          <Drawer.Viewport>
            <Drawer.Popup>
              Drawer content
              <button type="button" onclick={() => (mounted = false)}>Unmount root</button>
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      {/snippet}
    </Drawer.Root>
  {/if}
{:else if mode === 'aria-controls'}
  <Drawer.Root>
    <Drawer.Trigger>Open</Drawer.Trigger>
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup data-testid="popup">Drawer</Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'snap-reset'}
  <div>
    <div data-testid="active-snap">{String(snapPoint)}</div>
    <Drawer.Root bind:open {snapPoints} bind:snapPoint>
      <Drawer.Portal>
        <Drawer.Viewport data-testid="viewport">
          <Drawer.Popup data-testid="popup">
            Drawer
            <Drawer.Close data-testid="close">Close</Drawer.Close>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  </div>
{:else if mode === 'default-snap-reset'}
  <Drawer.Root defaultSnapPoint={snapPoints[1]} bind:open {snapPoints}>
    <DrawerRootProbes mode="active-snap" />
    <Drawer.Portal>
      <Drawer.Viewport data-testid="viewport">
        <Drawer.Popup data-testid="popup">
          Drawer
          <Drawer.Close data-testid="close">Close</Drawer.Close>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'snap-details'}
  <Drawer.Root
    bind:open
    {snapPoints}
    bind:snapPoint
    onSnapPointChange={(nextSnapPoint, eventDetails) => {
      snapPoint = nextSnapPoint;
      onSnapPointChange?.(nextSnapPoint, eventDetails);
    }}
  >
    <Drawer.Portal>
      <Drawer.Viewport data-testid="viewport">
        <Drawer.Popup data-testid="popup">
          Drawer
          <Drawer.Close data-testid="close">Close</Drawer.Close>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'canceled-close-snap'}
  <div>
    <div data-testid="active-snap">{String(snapPoint)}</div>
    <Drawer.Root
      bind:open={
        () => open,
        (next) => {
          if (next) open = next;
        }
      }
      onOpenChange={(nextOpen, eventDetails) => {
        if (!nextOpen) {
          eventDetails.cancel();
        } else {
          open = nextOpen;
        }
      }}
      {snapPoints}
      bind:snapPoint
    >
      <Drawer.Portal>
        <Drawer.Viewport data-testid="viewport">
          <Drawer.Popup data-testid="popup">
            Drawer
            <Drawer.Close data-testid="close">Close</Drawer.Close>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  </div>
{:else if mode === 'canceled-snap-change'}
  <Drawer.Root
    defaultSnapPoint="300px"
    {onSnapPointChange}
    snapPoints={['100px', '300px']}
  >
    <DrawerRootProbes mode="context-controls" />
  </Drawer.Root>
{:else if mode === 'nested-progress'}
  <Drawer.Root>
    <DrawerRootProbes mode="progress-probe" />
    <DrawerNestedSwipeSubscriber onChange={() => onProgressChange?.()} />
    <Drawer.Root>
      <DrawerRootProbes mode="progress-controls" />
    </Drawer.Root>
  </Drawer.Root>
{:else if mode === 'missing-context'}
  <DrawerRootProbes mode="missing" />
{:else if mode === 'provider-phase'}
  <Drawer.Provider>
    {#if showDrawer}
      <DrawerProviderPhaseProbe
        role="patch"
        onMountSetOpen={() => onMountSetOpen?.()}
        onTeardownRemove={() => onTeardownRemove?.()}
      />
      <Drawer.Root modal={false} open={rootOpen} defaultOpen={rootDefaultOpen} />
      <DrawerProviderPhaseProbe
        role="passive"
        onMountPassive={() => onMountPassive?.()}
        onTeardownPassive={() => onTeardownPassive?.()}
      />
    {/if}
    <Drawer.IndentBackground data-testid="background" />
  </Drawer.Provider>
{:else if mode === 'canceled-swipe'}
  <Drawer.Root
    bind:open
    onOpenChange={(nextOpen, eventDetails) => {
      if (!nextOpen && eventDetails.reason === REASONS.swipe) {
        eventDetails.cancel();
        return;
      }
      open = nextOpen;
    }}
    swipeDirection="down"
  >
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport data-testid="viewport" style={{ height: '300px' }}>
        <Drawer.Popup data-testid="popup" style={{ height: '200px' }}>Drawer</Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'controlled-always-open'}
  <Drawer.Root
    bind:open={() => true, () => {}}
    {onOpenChange}
    swipeDirection="down"
  >
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport data-testid="viewport" style={{ height: '300px' }}>
        <Drawer.Popup data-testid="popup" style={{ height: '200px' }}>Drawer</Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'controlled-swipe-snap'}
  <div>
    <div data-testid="active-snap">{String(snapPoint)}</div>
    <Drawer.Root bind:open {snapPoints} bind:snapPoint swipeDirection="down">
      <Drawer.Portal>
        <Drawer.Backdrop data-testid="backdrop" />
        <Drawer.Viewport data-testid="viewport" style={{ height: '600px' }}>
          <Drawer.Popup data-testid="popup" style={{ height: '600px' }}>Drawer</Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  </div>
{:else if mode === 'canceled-swipe-snap'}
  <div>
    <div data-testid="active-snap">{String(snapPoint)}</div>
    <Drawer.Root
      bind:open
      onOpenChange={(nextOpen, eventDetails) => {
        if (!nextOpen && eventDetails.reason === REASONS.swipe) {
          eventDetails.cancel();
          return;
        }
        open = nextOpen;
      }}
      {snapPoints}
      bind:snapPoint
      swipeDirection="down"
    >
      <Drawer.Portal>
        <Drawer.Backdrop data-testid="backdrop" />
        <Drawer.Viewport data-testid="viewport" style={{ height: '600px' }}>
          <Drawer.Popup data-testid="popup" style={{ height: '600px' }}>Drawer</Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  </div>
{:else if mode === 'snap-overshoot'}
  <Drawer.Root open defaultSnapPoint={1} snapPoints={['100px', 1]} swipeDirection="down">
    <Drawer.Portal>
      <Drawer.Viewport data-testid="viewport" style={{ height: '400px' }}>
        <Drawer.Popup data-testid="popup" style={{ height: '400px' }}>Drawer</Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'snap-swipe'}
  <div>
    <div data-testid="active-snap">{String(snapPoint)}</div>
    <Drawer.Root
      bind:open
      onOpenChange={(nextOpen, details) => {
        open = nextOpen;
        onOpenChange?.(nextOpen, details);
      }}
      {snapPoints}
      bind:snapPoint
      swipeDirection="down"
    >
      <Drawer.Portal>
        <Drawer.Viewport data-testid="viewport" style={{ height: '600px' }}>
          <Drawer.Popup data-testid="popup" style={{ height: '600px' }}>Drawer</Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  </div>
{:else if mode === 'snap-sequential-skip'}
  <div>
    <div data-testid="active-snap">{String(snapPoint)}</div>
    <Drawer.Root
      open
      {snapPoints}
      bind:snapPoint
      swipeDirection="down"
      snapToSequentialPoints
    >
      <Drawer.Portal>
        <Drawer.Viewport data-testid="viewport" style={{ height: '600px' }}>
          <Drawer.Popup data-testid="popup" style={{ height: '600px' }}>Drawer</Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  </div>
{:else if mode === 'snap-gesture'}
  <div>
    <output data-testid="active-snap">{String(snapPoint)}</output>
    <Drawer.Root
      bind:open={
        () => open,
        (next) => {
          if (!rejectClose) {
            open = next;
          }
        }
      }
      {snapPoints}
      bind:snapPoint
      {snapToSequentialPoints}
      {swipeDirection}
    >
      <Drawer.Portal {keepMounted}>
        <Drawer.Backdrop data-testid="backdrop" />
        <Drawer.Viewport data-testid="viewport" style={{ height: '600px' }}>
          <Drawer.Popup data-testid="popup" style={{ height: '600px' }}>Drawer</Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  </div>
{:else if mode === 'uncontrolled-slow'}
  <Drawer.Root defaultOpen swipeDirection="down">
    <Drawer.Portal>
      <Drawer.Viewport data-testid="viewport">
        <Drawer.Popup data-testid="popup" style={{ height: '200px' }}>Drawer</Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'close-watcher'}
  <Drawer.Root defaultOpen {onOpenChange}>
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup>Drawer</Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'close-watcher-stepped'}
  {#if controlled}
    <Drawer.Root
      bind:open
      onOpenChange={(nextOpen, details) => {
        if (step > 0 && details.event.cancelable) {
          details.cancel();
          step -= 1;
          return;
        }
        open = nextOpen;
      }}
    >
      <Drawer.Portal>
        <Drawer.Viewport>
          <Drawer.Popup>step {step}</Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  {:else}
    <Drawer.Root
      defaultOpen
      onOpenChange={(_nextOpen, details) => {
        if (step > 0 && details.event.cancelable) {
          details.cancel();
          step -= 1;
        }
      }}
    >
      <Drawer.Portal>
        <Drawer.Viewport>
          <Drawer.Popup>step {step}</Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  {/if}
{/if}
