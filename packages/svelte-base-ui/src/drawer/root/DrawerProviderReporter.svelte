<script lang="ts">
  import { addEventListener } from '../../utils/addEventListener.js';
  import { NOOP } from '../../internals/noop.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { ownerWindow } from '../../utils/owner.js';
  import { platform } from '../../utils/platform/index.js';
  import { useDialogRootContext } from '../../dialog/root/DialogRootContext.svelte.js';
  import { useDrawerProviderContext } from '../DrawerContext.svelte.js';

  const providerContext = useDrawerProviderContext();
  const store = useDialogRootContext();

  const isTopmost = $derived(store.nestedOpenDialogCount === 0);

  $effect.pre(() => {
    if (!providerContext) {
      return undefined;
    }
    return () => {
      providerContext.removeDrawer(store);
    };
  });

  $effect.pre(() => {
    providerContext?.setDrawerOpen(store, store.open);
  });

  $effect(() => {
    // CloseWatcher enables the Android back gesture (Chromium-only).
    // Keep this Android-only for now to avoid interfering with Escape/nesting semantics on desktop due to `createDismiss`.
    if (!store.open || !isTopmost || !platform.os.android) {
      return undefined;
    }

    const win = ownerWindow(store.popupElement);

    const CloseWatcherCtor = (win as Window & { CloseWatcher?: (new () => any) | undefined })
      .CloseWatcher;
    if (!CloseWatcherCtor) {
      return undefined;
    }

    function handleCancel(event: Event) {
      if (!store.open) {
        return;
      }

      const eventDetails = createChangeEventDetails(REASONS.closeWatcher, event);

      if (!event.cancelable) {
        // The browser lets only one close request per user activation be prevented; any further
        // request closes the drawer regardless, like a native `<dialog>`.
        eventDetails.cancel = NOOP;
      }

      store.setOpen(false, eventDetails as any);

      if (eventDetails.isCanceled) {
        // Keeps this watcher active for the next close request.
        event.preventDefault();
      }
    }

    const closeWatcher = new CloseWatcherCtor();
    const unsubscribe = addEventListener(closeWatcher, 'cancel', handleCancel);

    return () => {
      unsubscribe();
      closeWatcher.destroy();
    };
  });
</script>
