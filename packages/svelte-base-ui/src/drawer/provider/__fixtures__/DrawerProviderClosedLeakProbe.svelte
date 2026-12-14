<script lang="ts">
  import { useDrawerProviderContext } from '../../DrawerContext.svelte.js';

  let { drawerRefs }: { drawerRefs: Array<WeakRef<object>> } = $props();

  const context = useDrawerProviderContext()!;
</script>

<button
  type="button"
  onclick={() => {
    for (let i = 0; i < 10; i += 1) {
      const drawer = {};
      drawerRefs.push(new WeakRef(drawer));
      context.setDrawerOpen(drawer, false);
      context.removeDrawer(drawer);
    }
  }}
>
  Register closed drawers
</button>
