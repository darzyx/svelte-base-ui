<script lang="ts">
  import { untrack } from 'svelte';
  import { useDialogRootContext } from '../../../dialog/root/DialogRootContext.svelte.js';
  import { useDrawerProviderContext } from '../../DrawerContext.svelte.js';
  import type { DialogStore } from '../../../dialog/store/DialogStore.svelte.js';
  import type { DrawerProviderContextValue } from '../../DrawerContext.svelte.js';

  let {
    storeRef,
    providerRef,
    onPassiveEffect,
    onLayoutEffect,
  }: {
    storeRef?: { current: DialogStore<unknown> | null };
    providerRef?: { current: DrawerProviderContextValue | null };
    onPassiveEffect?: () => void;
    onLayoutEffect?: () => void;
  } = $props();

  const initialStoreRef = untrack(() => storeRef);
  const initialProviderRef = untrack(() => providerRef);
  if (initialStoreRef) {
    initialStoreRef.current = useDialogRootContext();
  }
  if (initialProviderRef) {
    initialProviderRef.current = useDrawerProviderContext();
  }

  $effect.pre(() => {
    onLayoutEffect?.();
  });

  $effect(() => {
    onPassiveEffect?.();
  });
</script>
