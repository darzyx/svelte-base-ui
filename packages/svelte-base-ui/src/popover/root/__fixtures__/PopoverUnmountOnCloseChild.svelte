<script lang="ts">
  import type { PopoverRootActions } from '../../types.js';

  interface Props {
    open: boolean;
    getActions: () => PopoverRootActions | undefined;
  }

  let { open, getActions }: Props = $props();

  $effect.pre(() => {
    if (!open) {
      getActions()?.unmount();
    }
  });
</script>
