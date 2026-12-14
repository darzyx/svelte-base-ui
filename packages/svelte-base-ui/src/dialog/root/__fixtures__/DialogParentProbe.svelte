<script lang="ts">
  import { untrack } from 'svelte';
  import { useDialogRootContext } from '../DialogRootContext.svelte.js';

  interface Props {
    onStore: (store: ReturnType<typeof useDialogRootContext>) => void;
  }

  let { onStore }: Props = $props();
  const store = useDialogRootContext();
  untrack(() => onStore)(store);
</script>
