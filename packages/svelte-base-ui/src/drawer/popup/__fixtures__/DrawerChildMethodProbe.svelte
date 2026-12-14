<script lang="ts">
  import { useDrawerRootContext } from '../../DrawerContext.svelte.js';

  let {
    onFrontmostHeight,
    onNestedPresence,
  }: {
    onFrontmostHeight: (height: number) => void;
    onNestedPresence: (present: boolean) => void;
  } = $props();

  const context = useDrawerRootContext();
  const origHeight = context.notifyParentFrontmostHeight;
  const origPresence = context.notifyParentHasNestedDrawer;

  context.notifyParentFrontmostHeight = (height: number) => {
    onFrontmostHeight(height);
    origHeight?.(height);
  };
  context.notifyParentHasNestedDrawer = (present: boolean) => {
    onNestedPresence(present);
    origPresence?.(present);
  };
</script>
