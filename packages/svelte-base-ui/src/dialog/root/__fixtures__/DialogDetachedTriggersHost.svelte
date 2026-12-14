<script lang="ts">
  import { Dialog } from '../../index.js';
  import { Popover } from '../../../popover/index.js';
  import DialogEffectAction from './DialogEffectAction.svelte';
  import DialogDetachedTriggersChildTriggers from './DialogDetachedTriggersChildTriggers.svelte';

  interface Props {
    scenario: string;
    handle?: any;
    handle2?: any;
    mounted?: boolean | undefined;
    phase?: 'outgoing' | 'overlap' | 'incoming' | undefined;
    showTrigger?: boolean | undefined;
    onBystanderRender?: (() => void) | undefined;
    onOpenChange?: ((open: boolean, details: any) => void) | undefined;
    onEffectAction?: (() => void) | undefined;
  }

  let {
    scenario,
    handle,
    handle2,
    mounted = true,
    phase = 'outgoing',
    showTrigger = false,
    onBystanderRender,
    onOpenChange,
    onEffectAction,
  }: Props = $props();

  let dirtyPhase = $state<'dirty' | 'main'>('dirty');
  let activeHandle = $state<any>(undefined);
  let attached = $state(false);
  let payloads = $state([1, 2]);
  let localMounted = $state(true);
  let remountMode = $state<'controlled' | 'unmounted' | 'uncontrolled'>('controlled');
  let remountMode2 = $state<'uncontrolled' | 'unmounted' | 'controlled'>('uncontrolled');
  let declinedOpen = $state(false);

  $effect.pre(() => {
    if (activeHandle === undefined && handle !== undefined) {
      activeHandle = handle;
    }
  });

  function trackBystander(props: Record<string, any>) {
    onBystanderRender?.();
    return props;
  }
</script>

{#if scenario === 'no-rerender'}
  <div>
    <Dialog.Trigger {handle} id="trigger-1">Trigger 1</Dialog.Trigger>
    <Dialog.Trigger {handle} id="trigger-2">Trigger 2</Dialog.Trigger>
    <Dialog.Trigger {handle} id="trigger-3">
      {#snippet render(props)}
        {@const p = trackBystander(props)}
        <button {...p}>Trigger 3</button>
      {/snippet}
    </Dialog.Trigger>
    <Dialog.Root {handle}>
      <Dialog.Portal>
        <Dialog.Popup data-testid="popup">Content</Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  </div>
{:else if scenario === 'escape-inactive-inside-popover'}
  <Popover.Root defaultOpen>
    <Popover.Trigger>Popover trigger</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup data-testid="popover">
          <Dialog.Root {handle} modal={false}>
            <Dialog.Trigger {handle}>Dialog trigger 1</Dialog.Trigger>
            <Dialog.Trigger {handle}>Dialog trigger 2</Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Popup data-testid="dialog">Dialog</Dialog.Popup>
            </Dialog.Portal>
          </Dialog.Root>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'topmost-over-opened-while-closed'}
  <Dialog.Root {handle}>
    <Dialog.Portal>
      <Dialog.Backdrop data-testid="help-backdrop" />
      <Dialog.Popup data-testid="help">Help</Dialog.Popup>
    </Dialog.Portal>
    <Dialog.Root>
      <Dialog.Trigger>Open section</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Popup data-testid="section">
          <Dialog.Trigger {handle}>Open help</Dialog.Trigger>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  </Dialog.Root>
{:else if scenario === 'reset-nested-state-on-close'}
  <Dialog.Root {handle}>
    <Dialog.Portal>
      <Dialog.Popup data-testid="help">Help</Dialog.Popup>
    </Dialog.Portal>
    <Dialog.Root handle={handle2}>
      <Dialog.Portal>
        <Dialog.Popup data-testid="section">Section</Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  </Dialog.Root>
{:else if scenario === 'update-parent-nested-repeatedly'}
  <Dialog.Root defaultOpen>
    <Dialog.Portal>
      <Dialog.Popup data-testid="parent">
        <Dialog.Trigger {handle}>Open child</Dialog.Trigger>
        <Dialog.Root {handle}>
          <Dialog.Portal>
            <Dialog.Popup data-testid="child">
              <Dialog.Close>Close child</Dialog.Close>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'closed-handle-sibling-preserves-nested'}
  <Dialog.Root defaultOpen {onOpenChange}>
    <Dialog.Portal>
      <Dialog.Backdrop data-testid="parent-backdrop" />
      <Dialog.Popup data-testid="parent">
        <Dialog.Root defaultOpen>
          <Dialog.Portal>
            <Dialog.Popup data-testid="nested">Nested</Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
        <Dialog.Root {handle}>
          <Dialog.Portal>
            <Dialog.Popup>Closed</Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'hydrate-fallback-store'}
  <Dialog.Root {handle} defaultOpen defaultTriggerId="trigger" />
  <Dialog.Trigger {handle} id="trigger">Trigger</Dialog.Trigger>
{:else if scenario === 'effect-open-on-mount'}
  <Dialog.Root {handle}>
    <DialogEffectAction onMountEffect={() => onEffectAction?.()} />
  </Dialog.Root>
{:else if scenario === 'effect-open-payload-on-mount'}
  <Dialog.Root {handle}>
    {#snippet children({ payload })}
      <span data-testid="payload">{payload ?? 'No payload'}</span>
      <DialogEffectAction onMountEffect={() => onEffectAction?.()} />
    {/snippet}
  </Dialog.Root>
{:else if scenario === 'effect-close-on-mount'}
  <Dialog.Root {handle} defaultOpen>
    <DialogEffectAction onMountEffect={() => onEffectAction?.()} />
  </Dialog.Root>
{:else if scenario === 'unmounted-root-open-payload'}
  {#if mounted}
    <Dialog.Root {handle}>
      {#snippet children({ payload })}
        <span data-testid="payload">{payload ?? 'No payload'}</span>
      {/snippet}
    </Dialog.Root>
  {/if}
{:else if scenario === 'switch-to-dirtied-handle'}
  {#if dirtyPhase === 'dirty'}
    <Dialog.Root handle={handle2}>
      {#snippet children({ payload })}
        <span data-testid="dirty-payload">{payload ?? 'No payload'}</span>
        <Dialog.Portal>
          <Dialog.Popup>
            Dirty dialog
            <button type="button" onclick={() => (dirtyPhase = 'main')}>
              Unmount dirty root
            </button>
          </Dialog.Popup>
        </Dialog.Portal>
      {/snippet}
    </Dialog.Root>
  {:else}
    <Dialog.Trigger handle={activeHandle} id="trigger" payload={1}>Trigger</Dialog.Trigger>
    <button type="button" onclick={() => (activeHandle = handle2)}>Switch to handle B</button>
    <Dialog.Root handle={activeHandle}>
      {#snippet children({ payload })}
        <span data-testid="payload">{payload ?? 'No payload'}</span>
        <Dialog.Portal>
          <Dialog.Popup>Dialog Content</Dialog.Popup>
        </Dialog.Portal>
      {/snippet}
    </Dialog.Root>
  {/if}
{:else if scenario === 'swap-handle-live-root'}
  <Dialog.Trigger handle={activeHandle} id="trigger">Trigger</Dialog.Trigger>
  <button type="button" onclick={() => (activeHandle = handle)}>Use handle A</button>
  <button type="button" onclick={() => (activeHandle = handle2)}>Use handle B</button>
  <Dialog.Root handle={activeHandle} modal={false} disablePointerDismissal>
    <Dialog.Portal>
      <Dialog.Popup>Dialog Content</Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'toggle-handle-live-root'}
  <Dialog.Trigger {handle} id="trigger">Trigger</Dialog.Trigger>
  <button type="button" onclick={() => (attached = !attached)}>Toggle handle</button>
  <Dialog.Root handle={attached ? handle : undefined} modal={false} disablePointerDismissal>
    <Dialog.Portal>
      <Dialog.Popup>Dialog Content</Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'same-commit-open-by-id'}
  <Dialog.Trigger {handle} id="other" payload={9}>Other</Dialog.Trigger>
  <Dialog.Trigger {handle} id="trigger" payload={5}>Trigger</Dialog.Trigger>
  <Dialog.Root {handle}>
    {#snippet children({ payload })}
      <span data-testid="payload">{payload ?? 'No payload'}</span>
      <Dialog.Portal>
        <Dialog.Popup>Dialog Content</Dialog.Popup>
      </Dialog.Portal>
    {/snippet}
  </Dialog.Root>
  <DialogEffectAction onMountEffect={() => onEffectAction?.()} />
{:else if scenario === 'transitioning-roots'}
  {#if phase === 'outgoing' || phase === 'overlap'}
    <Dialog.Root {handle}>
      <Dialog.Portal>
        <Dialog.Popup>Outgoing</Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  {/if}
  {#if phase === 'overlap' || phase === 'incoming'}
    <Dialog.Root {handle}>
      <Dialog.Portal>
        <Dialog.Popup>Incoming</Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  {/if}
{:else if scenario === 'multiple-triggers-within-root-reactive-payload'}
  <div>
    <Dialog.Root>
      {#snippet children({ payload })}
        <Dialog.Trigger id="trigger-1" payload={payloads[0]}>Dialog 1</Dialog.Trigger>
        <Dialog.Trigger id="trigger-2" payload={payloads[1]}>Dialog 2</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Popup style={{ position: 'relative' }}>
            <span data-testid="content">{payload}</span>
            <button type="button" onclick={() => (payloads = [8, 16])}>Update payloads</button>
          </Dialog.Popup>
        </Dialog.Portal>
      {/snippet}
    </Dialog.Root>
  </div>
{:else if scenario === 'remount-after-unmount-while-open'}
  <div>
    <Dialog.Trigger {handle} id="trigger-1">Trigger 1</Dialog.Trigger>
    <Dialog.Trigger {handle} id="trigger-2">Trigger 2</Dialog.Trigger>
    {#if !localMounted}
      <button type="button" onclick={() => (localMounted = true)}>Remount root</button>
    {/if}
    {#if localMounted}
      <Dialog.Root {handle}>
        <Dialog.Portal>
          <Dialog.Popup style={{ position: 'relative' }}>
            Dialog Content
            <button type="button" onclick={() => (localMounted = false)}>Unmount root</button>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    {/if}
  </div>
{:else if scenario === 'remount-resets-stale-payload'}
  <div>
    {#if !localMounted}
      <button type="button" onclick={() => (localMounted = true)}>Remount root</button>
    {/if}
    {#if localMounted}
      <Dialog.Root {handle}>
        {#snippet children({ payload })}
          <span data-testid="payload">{payload ?? 'No payload'}</span>
          <Dialog.Portal>
            <Dialog.Popup style={{ position: 'relative' }}>
              Dialog Content
              <button type="button" onclick={() => (localMounted = false)}>Unmount root</button>
            </Dialog.Popup>
          </Dialog.Portal>
        {/snippet}
      </Dialog.Root>
    {/if}
  </div>
{:else if scenario === 'remount-notifies-persistent-trigger'}
  <Dialog.Trigger {handle} id="trigger">Trigger</Dialog.Trigger>
  {#if !localMounted}
    <button type="button" onclick={() => (localMounted = true)}>Remount root</button>
  {/if}
  {#if localMounted}
    <Dialog.Root {handle}>
      <Dialog.Portal>
        <Dialog.Popup style={{ position: 'relative' }}>
          Dialog Content
          <button type="button" onclick={() => (localMounted = false)}>Unmount root</button>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  {/if}
{:else if scenario === 'remount-controlled-to-uncontrolled'}
  <div>
    <Dialog.Trigger {handle} id="trigger">Trigger</Dialog.Trigger>
    <button type="button" onclick={() => (remountMode = 'unmounted')}>Unmount root</button>
    {#if remountMode === 'unmounted'}
      <button type="button" onclick={() => (remountMode = 'uncontrolled')}>
        Remount uncontrolled root
      </button>
    {/if}
    {#if remountMode === 'controlled'}
      <Dialog.Root {handle} open triggerId="trigger">
        <Dialog.Portal>
          <Dialog.Popup>
            Dialog Content
            <button type="button" onclick={() => (remountMode = 'unmounted')}>Unmount root</button>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    {/if}
    {#if remountMode === 'uncontrolled'}
      <Dialog.Root {handle}>
        <Dialog.Portal>
          <Dialog.Popup>Dialog Content</Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    {/if}
  </div>
{:else if scenario === 'remount-uncontrolled-to-controlled'}
  <div>
    <Dialog.Trigger {handle} id="trigger">Trigger</Dialog.Trigger>
    <button type="button" onclick={() => (remountMode2 = 'unmounted')}>Unmount root</button>
    {#if remountMode2 === 'unmounted'}
      <button type="button" onclick={() => (remountMode2 = 'controlled')}>
        Remount controlled root
      </button>
    {/if}
    {#if remountMode2 === 'uncontrolled'}
      <Dialog.Root {handle}>
        <Dialog.Portal>
          <Dialog.Popup>Dialog Content</Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    {/if}
    {#if remountMode2 === 'controlled'}
      <Dialog.Root {handle} open triggerId="trigger">
        <Dialog.Portal>
          <Dialog.Popup>Dialog Content</Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    {/if}
  </div>
{:else if scenario === 'handle-recreated-while-open'}
  <Dialog.Trigger id="trigger" {handle}>Trigger</Dialog.Trigger>
  <Dialog.Root {handle} open triggerId="trigger" modal={false}>
    <Dialog.Portal>
      <Dialog.Popup data-testid="popup">Dialog Content</Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'detached-reactive-payload'}
  <div>
    <DialogDetachedTriggersChildTriggers {handle} />
    <Dialog.Root modal={false} disablePointerDismissal {handle}>
      {#snippet children({ payload })}
        <Dialog.Portal>
          <Dialog.Popup>
            <span data-testid="content">{(payload as (() => number) | undefined)?.()}</span>
          </Dialog.Popup>
        </Dialog.Portal>
      {/snippet}
    </Dialog.Root>
  </div>
{:else if scenario === 'escape-from-inactive-detached-trigger'}
  <Dialog.Trigger {handle}>Trigger 1</Dialog.Trigger>
  <Dialog.Trigger {handle}>Trigger 2</Dialog.Trigger>
  <Dialog.Root {handle} modal={false}>
    <Dialog.Portal>
      <Dialog.Popup>Dialog Content</Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'imperative-open-by-id-after-remount'}
  <div>
    <Dialog.Trigger {handle} id="trigger" payload={7}>Trigger</Dialog.Trigger>
    {#if !localMounted}
      <button type="button" onclick={() => (localMounted = true)}>Remount root</button>
    {/if}
    {#if localMounted}
      <Dialog.Root {handle}>
        {#snippet children({ payload })}
          <span data-testid="payload">{payload ?? 'No payload'}</span>
          <Dialog.Portal>
            <Dialog.Popup style={{ position: 'relative' }}>
              Dialog Content
              <button type="button" onclick={() => (localMounted = false)}>Unmount root</button>
            </Dialog.Popup>
          </Dialog.Portal>
        {/snippet}
      </Dialog.Root>
    {/if}
  </div>
{:else if scenario === 'stop-resolving-handle-a-after-switch-b'}
  <div>
    <Dialog.Trigger {handle} id="a" payload={1}>A trigger</Dialog.Trigger>
    <button type="button" onclick={() => (activeHandle = handle2)}>Switch root to B</button>
    <Dialog.Root handle={activeHandle} modal={false} disablePointerDismissal>
      <Dialog.Portal>
        <Dialog.Popup>Dialog Content</Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  </div>
{:else if scenario === 'open-with-payload-unassociated'}
  <div>
    <Dialog.Trigger {handle} id="trigger" payload="from trigger">Trigger</Dialog.Trigger>
    <Dialog.Root {handle}>
      {#snippet children({ payload })}
        <Dialog.Portal>
          <Dialog.Popup data-testid="content">{payload}</Dialog.Popup>
        </Dialog.Portal>
      {/snippet}
    </Dialog.Root>
  </div>
{:else if scenario === 'trigger-mounts-while-open-with-payload'}
  <div>
    {#if showTrigger}
      <Dialog.Trigger {handle} id="trigger" payload="from trigger">Trigger</Dialog.Trigger>
    {/if}
    <Dialog.Root {handle}>
      {#snippet children({ payload })}
        <Dialog.Portal>
          <Dialog.Popup data-testid="content">{payload}</Dialog.Popup>
        </Dialog.Portal>
      {/snippet}
    </Dialog.Root>
  </div>
{:else if scenario === 'declined-close-keeps-programmatic-payload'}
  <div>
    {#if showTrigger}
      <Dialog.Trigger {handle} id="trigger" payload="from trigger">Trigger</Dialog.Trigger>
    {/if}
    <Dialog.Root
      {handle}
      bind:open={() => declinedOpen, () => {}}
      onOpenChange={(nextOpen) => {
        if (nextOpen) {
          declinedOpen = true;
        }
      }}
    >
      {#snippet children({ payload })}
        <Dialog.Portal>
          <Dialog.Popup data-testid="content">{payload}</Dialog.Popup>
        </Dialog.Portal>
      {/snippet}
    </Dialog.Root>
  </div>
{/if}
