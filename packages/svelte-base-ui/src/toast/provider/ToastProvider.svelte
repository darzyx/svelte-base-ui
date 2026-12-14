<script lang="ts">
  import { untrack } from 'svelte';
  import { addEventListener } from '../../utils/addEventListener.js';
  import { mergeCleanups } from '../../utils/mergeCleanups.js';
  import { ToastStore } from '../ToastStore.svelte.js';
  import { setToastProviderContext } from '../ToastContext.svelte.js';
  import type { ToastProviderProps } from '../types.js';

  let { timeout = 5000, limit = 3, toastManager, children }: ToastProviderProps = $props();

  const store = new ToastStore({
    timeout: untrack(() => timeout),
    limit: untrack(() => limit),
  });

  $effect.pre(() => {
    store.syncProviderProps(timeout, limit);
  });

  $effect(() => {
    return store.dispose;
  });

  $effect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }
    return mergeCleanups(
      addEventListener(window, 'blur', () => store.setWindowFocused(false)),
      addEventListener(window, 'focus', () => store.setWindowFocused(true)),
    );
  });

  $effect(() => {
    const manager = toastManager;
    if (!manager) {
      return undefined;
    }

    return manager[' subscribe'](({ action, options }) => {
      const id = options.id;
      if (action === 'promise' && options.promise) {
        const resultPromise = store.promise(options.promise, options);
        options.setPromise?.(resultPromise);
      } else if (action === 'update' && id) {
        store.update(id, options.updates);
      } else if (action === 'close') {
        store.close(id);
      } else {
        store.add(options);
      }
    });
  });

  setToastProviderContext(store);
</script>

{@render children?.()}
