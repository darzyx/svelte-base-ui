<script lang="ts">
  import { untrack } from 'svelte';
  import { useToastManager } from '../index.js';
  import { useToastProviderContext } from '../ToastContext.svelte.js';

  let {
    mode,
    active = false,
    onClose,
    observeToasts,
  }: {
    mode: 'add-single' | 'add-two' | 'observe';
    active?: boolean;
    onClose?: () => void;
    observeToasts?: (toasts: Array<{ id: string; limited: boolean | undefined }>) => void;
  } = $props();

  const manager = useToastManager();
  const store = useToastProviderContext();

  $effect.pre(() => {
    if (!active) return;
    untrack(() => {
      if (mode === 'add-single') {
        manager.add({ id: 'toast', title: 'Toast', onClose });
      } else if (mode === 'add-two') {
        manager.add({ id: 'first', title: 'First', timeout: 0 });
        manager.add({ id: 'second', title: 'Second', timeout: 0 });
      } else if (mode === 'observe') {
        observeToasts?.(
          store.state.toasts.map((toast) => ({
            id: toast.id,
            limited: toast.limited,
          })),
        );
      }
    });
  });
</script>
