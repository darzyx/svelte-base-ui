<script lang="ts">
  import { untrack } from 'svelte';
  import { ToastStore } from '../ToastStore.svelte.js';
  import { setToastProviderContext } from '../ToastContext.svelte.js';
  import type { ToastProviderProps } from '../types.js';

  let { timeout = 5000, limit = 3, toastManager, children }: ToastProviderProps = $props();

  const store = new ToastStore({
    timeout: untrack(() => timeout),
    limit: untrack(() => limit),
    viewport: null,
    toasts: [],
    hovering: false,
    focused: false,
    isWindowFocused: true,
    prevFocusElement: null,
  });

  $effect.pre(() => {
    store.syncProviderProps(timeout, limit);
  });

  $effect(store.disposeEffect);

  $effect(() => {
    const manager = toastManager;
    if (!manager) {
      return undefined;
    }

    return manager[' subscribe'](({ action, options }) => {
      const id = options.id;
      if (action === 'promise' && options.promise) {
        store.promiseToast(options.promise, options);
      } else if (action === 'update' && id) {
        store.updateToast(id, options.updates);
      } else if (action === 'close') {
        store.closeToast(id);
      } else {
        store.addToast(options);
      }
    });
  });

  setToastProviderContext(store);
</script>

{@render children?.()}
