<script lang="ts">
  import { createDismiss, type FloatingRootStore } from '../index.js';

  interface Props {
    store: FloatingRootStore;
    outsidePress: boolean;
  }

  let { store, outsidePress }: Props = $props();

  const dismiss = createDismiss(
    () => store,
    {
      outsidePress: () => outsidePress,
      outsidePressEvent: () => 'sloppy',
    },
  );

  const floatingProps = $derived(dismiss().floating ?? {});
</script>

<button type="button" {...floatingProps}></button>
