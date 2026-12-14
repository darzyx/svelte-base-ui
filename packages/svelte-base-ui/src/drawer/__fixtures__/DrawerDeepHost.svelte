<script lang="ts">
  import { Drawer } from '../index.js';

  let {
    defaultOpen = true,
    swipeDirection = 'down',
    snapPoints,
    defaultSnapPoint,
    modal = true,
    disablePointerDismissal = false,
    nested = false,
    onOpenChange,
    onSnapPointChange,
  }: {
    defaultOpen?: boolean;
    swipeDirection?: 'up' | 'down' | 'left' | 'right';
    snapPoints?: Array<number | string>;
    defaultSnapPoint?: number | string | null;
    modal?: boolean;
    disablePointerDismissal?: boolean;
    nested?: boolean;
    onOpenChange?: (open: boolean, details: any) => void;
    onSnapPointChange?: (snap: number | string | null, details: any) => void;
  } = $props();
</script>

<button type="button" data-testid="drawer-outside">Outside</button>
<Drawer.Provider>
  <Drawer.Root
    {defaultOpen}
    {swipeDirection}
    {snapPoints}
    {defaultSnapPoint}
    {modal}
    {disablePointerDismissal}
    {onOpenChange}
    {onSnapPointChange}
  >
    <Drawer.Trigger data-testid="drawer-trigger">Open</Drawer.Trigger>
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="drawer-backdrop" />
      <Drawer.Viewport data-testid="drawer-viewport">
        <Drawer.Popup
          data-testid="drawer-popup"
          style="position: fixed; top: 0; left: 0; z-index: 1; width: 320px; height: 400px;"
        >
          <Drawer.Content data-testid="drawer-content">
            <Drawer.Title data-testid="drawer-title">Drawer</Drawer.Title>
            <Drawer.Close data-testid="drawer-close">Close</Drawer.Close>
            {#if nested}
              <Drawer.Root defaultOpen>
                <Drawer.Trigger data-testid="nested-trigger">Nested</Drawer.Trigger>
                <Drawer.Portal>
                  <Drawer.Backdrop data-testid="nested-backdrop" />
                  <Drawer.Viewport>
                    <Drawer.Popup data-testid="nested-popup">
                      <Drawer.Title>Nested Drawer</Drawer.Title>
                      <Drawer.Close data-testid="nested-close">Close Nested</Drawer.Close>
                    </Drawer.Popup>
                  </Drawer.Viewport>
                </Drawer.Portal>
              </Drawer.Root>
            {/if}
          </Drawer.Content>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
</Drawer.Provider>
