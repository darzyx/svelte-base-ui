<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { Drawer } from '../../index.js';
  import type { DrawerSnapPoint } from '../../types.js';
  import DrawerSnapPointProbe from './DrawerSnapPointProbe.svelte';

  let {
    snapPoints,
    snapPoint,
    popupHeight = 300,
    viewportHeight = 400,
  }: {
    snapPoints: Array<DrawerSnapPoint>;
    snapPoint?: DrawerSnapPoint | null | undefined;
    popupHeight?: number;
    viewportHeight?: number;
  } = $props();

  const viewportHeightAttachment: Attachment<HTMLElement> = (node) => {
    Object.defineProperty(node, 'offsetHeight', { configurable: true, value: viewportHeight });
  };

  const popupHeightAttachment: Attachment<HTMLElement> = (node) => {
    Object.defineProperty(node, 'offsetHeight', { configurable: true, value: popupHeight });
  };
</script>

<Drawer.Root open modal={false} {snapPoints} {snapPoint}>
  <DrawerSnapPointProbe />
  <Drawer.Portal>
    <Drawer.Viewport {@attach viewportHeightAttachment}>
      <Drawer.Popup data-testid="popup" {@attach popupHeightAttachment}>Drawer</Drawer.Popup>
    </Drawer.Viewport>
  </Drawer.Portal>
</Drawer.Root>
