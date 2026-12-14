<script lang="ts">
  import { useToastManager } from '../index.js';
  import type { ToastManagerAddOptions } from '../types.js';

  let {
    options = {
      title: 'title',
      description: 'description',
      actionProps: {
        id: 'action',
        children: 'action',
      },
    },
    label = 'add',
  }: {
    options?: ToastManagerAddOptions<any>;
    label?: string;
  } = $props();

  const manager = useToastManager();
</script>

<button
  type="button"
  onclick={() => {
    manager.add(options);
  }}
>
  {label}
</button>
