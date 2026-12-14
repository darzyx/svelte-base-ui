<script lang="ts">
  import { untrack } from 'svelte';
  import { useDrawerProviderContext } from '../../DrawerContext.svelte.js';

  let {
    role = 'both',
    onMountSetOpen,
    onTeardownRemove,
    onMountPassive,
    onTeardownPassive,
  }: {
    role?: 'patch' | 'passive' | 'both';
    onMountSetOpen?: () => void;
    onTeardownRemove?: () => void;
    onMountPassive?: () => void;
    onTeardownPassive?: () => void;
  } = $props();

  const initialRole = untrack(() => role);
  if (initialRole === 'patch' || initialRole === 'both') {
    const providerContext = useDrawerProviderContext();
    if (providerContext) {
      const { setDrawerOpen, removeDrawer } = providerContext;
      providerContext.setDrawerOpen = (...args) => {
        onMountSetOpen?.();
        setDrawerOpen(...args);
      };
      providerContext.removeDrawer = (...args) => {
        onTeardownRemove?.();
        removeDrawer(...args);
      };
    }
  }

  $effect(() => {
    if (role !== 'passive' && role !== 'both') {
      return undefined;
    }
    onMountPassive?.();
    return () => {
      onTeardownPassive?.();
    };
  });
</script>
