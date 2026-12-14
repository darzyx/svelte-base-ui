<script lang="ts">
  import { useDialogRootContext } from '../DialogRootContext.svelte.js';

  interface Props {
    onOpenChange: (details: { open: boolean; reason: string | null | undefined }) => void;
  }

  let { onOpenChange }: Props = $props();
  const store = useDialogRootContext();

  $effect(() => {
    const events = store.floatingRootContext.context.events;
    function handleOpenChange(details: { open: boolean; reason: string | null | undefined }) {
      onOpenChange(details);
    }
    events.on('openchange', handleOpenChange);
    return () => {
      events.off('openchange', handleOpenChange);
    };
  });
</script>
