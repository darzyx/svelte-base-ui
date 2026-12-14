<script lang="ts">
  import { untrack } from 'svelte';
  import { setDrawerProviderContext } from '../DrawerContext.svelte.js';
  import type { DrawerProviderProps } from '../types.js';

  let { children }: DrawerProviderProps = $props();

  let activeCount = $state(0);
  let swipeProgress = $state(0);

  setDrawerProviderContext({
    get active() {
      return activeCount > 0;
    },
    get swipeProgress() {
      return swipeProgress;
    },
    registerActiveDrawer() {
      untrack(() => {
        activeCount += 1;
      });
      return () => {
        untrack(() => {
          activeCount = Math.max(0, activeCount - 1);
          if (activeCount === 0) {
            swipeProgress = 0;
          }
        });
      };
    },
    setSwipeProgress(progress: number) {
      swipeProgress = progress;
    },
  });
</script>

{@render children?.()}
