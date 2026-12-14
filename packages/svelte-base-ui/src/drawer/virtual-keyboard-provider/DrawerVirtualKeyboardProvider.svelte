<script lang="ts">
  import { addEventListener } from '../../utils/addEventListener.js';
  import { mergeCleanups } from '../../utils/mergeCleanups.js';
  import { setDrawerVirtualKeyboardContext } from '../DrawerContext.svelte.js';
  import type { DrawerVirtualKeyboardProviderProps } from '../types.js';

  let { children }: DrawerVirtualKeyboardProviderProps = $props();

  let keyboardHeight = $state(0);

  $effect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) {
      return undefined;
    }

    const vv = window.visualViewport;
    function update(): void {
      const diff = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      keyboardHeight = diff > 50 ? diff : 0;
    }

    update();
    return mergeCleanups(
      addEventListener(vv, 'resize', update),
      addEventListener(vv, 'scroll', update),
    );
  });

  setDrawerVirtualKeyboardContext({
    get keyboardHeight() {
      return keyboardHeight;
    },
  });
</script>

{@render children?.()}
