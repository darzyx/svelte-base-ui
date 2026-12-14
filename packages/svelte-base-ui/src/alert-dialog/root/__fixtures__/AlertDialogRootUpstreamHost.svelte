<script lang="ts">
  import { AlertDialog } from '../../index.js';
  import { useDialogRootContext } from '../../../dialog/root/DialogRootContext.svelte.js';

  interface Props {
    scenario:
      | 'aria'
      | 'sync-contained'
      | 'sync-detached'
      | 'no-rerender'
      | 'viewport'
      | 'backdrop-click'
      | 'vetoed-close'
      | 'remount-while-open'
      | 'enforces-state'
      | 'modality';
    handle?: ReturnType<typeof AlertDialog.createHandle<any>> | undefined;
    onOpenChange?: ((open: boolean, details: any) => void) | undefined;
    onBystanderRender?: (() => void) | undefined;
  }

  let { scenario, handle, onOpenChange, onBystanderRender }: Props = $props();

  let controlledOpen = $state(false);
  let mounted = $state(true);

  function trackBystander(props: Record<string, any>) {
    onBystanderRender?.();
    return props;
  }
</script>

{#if scenario === 'aria'}
  <AlertDialog.Root open>
    <AlertDialog.Trigger />
    <AlertDialog.Portal>
      <AlertDialog.Backdrop />
      <AlertDialog.Popup>
        <AlertDialog.Title>title text</AlertDialog.Title>
        <AlertDialog.Description>description text</AlertDialog.Description>
      </AlertDialog.Popup>
    </AlertDialog.Portal>
  </AlertDialog.Root>
{:else if scenario === 'sync-contained'}
  <AlertDialog.Root {handle} defaultOpen defaultTriggerId="trigger">
    <AlertDialog.Trigger id="trigger">Open</AlertDialog.Trigger>
    <AlertDialog.Portal>
      <AlertDialog.Popup>Dialog</AlertDialog.Popup>
    </AlertDialog.Portal>
  </AlertDialog.Root>
{:else if scenario === 'sync-detached'}
  <AlertDialog.Trigger {handle} id="trigger">Open</AlertDialog.Trigger>
  <AlertDialog.Root {handle} defaultOpen defaultTriggerId="trigger">
    <AlertDialog.Portal>
      <AlertDialog.Popup>Dialog</AlertDialog.Popup>
    </AlertDialog.Portal>
  </AlertDialog.Root>
{:else if scenario === 'no-rerender'}
  <div>
    <AlertDialog.Trigger {handle} id="trigger-1">Trigger 1</AlertDialog.Trigger>
    <AlertDialog.Trigger {handle} id="trigger-2">
      {#snippet render(props)}
        {@const p = trackBystander(props)}
        <button {...p}>Trigger 2</button>
      {/snippet}
    </AlertDialog.Trigger>
    <AlertDialog.Root {handle}>
      <AlertDialog.Portal>
        <AlertDialog.Popup data-testid="popup">
          <AlertDialog.Close>Close</AlertDialog.Close>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  </div>
{:else if scenario === 'viewport'}
  <AlertDialog.Root open>
    <AlertDialog.Portal>
      <AlertDialog.Viewport data-testid="viewport">
        <AlertDialog.Popup>Dialog</AlertDialog.Popup>
      </AlertDialog.Viewport>
    </AlertDialog.Portal>
  </AlertDialog.Root>
{:else if scenario === 'backdrop-click'}
  <AlertDialog.Root defaultOpen {onOpenChange}>
    <AlertDialog.Trigger>Open</AlertDialog.Trigger>
    <AlertDialog.Portal>
      <AlertDialog.Popup>
        <AlertDialog.Close>Close</AlertDialog.Close>
      </AlertDialog.Popup>
    </AlertDialog.Portal>
  </AlertDialog.Root>
{:else if scenario === 'vetoed-close'}
  <AlertDialog.Root
    {handle}
    bind:open={() => controlledOpen, () => {}}
    onOpenChange={(nextOpen) => {
      if (nextOpen) {
        controlledOpen = true;
      }
    }}
  >
    <AlertDialog.Trigger>Open</AlertDialog.Trigger>
    <AlertDialog.Portal>
      <AlertDialog.Popup>
        <AlertDialog.Title>Confirm</AlertDialog.Title>
        <AlertDialog.Close>Cancel</AlertDialog.Close>
      </AlertDialog.Popup>
    </AlertDialog.Portal>
  </AlertDialog.Root>
{:else if scenario === 'remount-while-open'}
  <div>
    <AlertDialog.Trigger {handle} id="trigger">Trigger</AlertDialog.Trigger>
    {#if !mounted}
      <button type="button" onclick={() => (mounted = true)}>Remount root</button>
    {/if}
    {#if mounted}
      <AlertDialog.Root {handle}>
        <AlertDialog.Portal>
          <AlertDialog.Popup>
            Alert dialog content
            <button type="button" onclick={() => (mounted = false)}>Unmount root</button>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    {/if}
  </div>
{:else if scenario === 'enforces-state'}
  <AlertDialog.Trigger {handle}>Open</AlertDialog.Trigger>
  <AlertDialog.Root {handle}>
    {@const store = useDialogRootContext()}
    <div
      data-testid="alert-dialog-state"
      data-modal={String(store.modal)}
      data-disable-pointer-dismissal={String(store.disablePointerDismissal)}
      data-role={store.role}
    ></div>
    <AlertDialog.Portal>
      <AlertDialog.Popup>Content</AlertDialog.Popup>
    </AlertDialog.Portal>
  </AlertDialog.Root>
{:else if scenario === 'modality'}
  <AlertDialog.Root defaultOpen>
    <AlertDialog.Trigger>Open Dialog</AlertDialog.Trigger>
    <AlertDialog.Portal>
      <AlertDialog.Popup>
        <AlertDialog.Close>Close Dialog</AlertDialog.Close>
      </AlertDialog.Popup>
    </AlertDialog.Portal>
  </AlertDialog.Root>
{/if}
