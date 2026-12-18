<script lang="ts">
  import { Drawer, type DrawerRootChangeEventDetails } from '../../index.js';
  import FloatingPortal from '../../../floating/FloatingPortal.svelte';

  interface Props {
    scenario: 'portaled-descendant' | 'held-flick-scroll' | 'backdrop-swipe-strength';
    portalContainer?: HTMLElement | null;
    onOpenChange?: (open: boolean, details: DrawerRootChangeEventDetails) => void;
  }

  let { scenario, portalContainer = null, onOpenChange }: Props = $props();
</script>

{#if scenario === 'portaled-descendant'}
  <Drawer.Root open {onOpenChange} swipeDirection="down">
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport data-testid="viewport">
        <Drawer.Popup data-testid="popup">
          <Drawer.Content>Content</Drawer.Content>
          {#if portalContainer}
            <FloatingPortal container={portalContainer}>
              <div data-testid="portaled-popup">Portaled popup</div>
            </FloatingPortal>
          {/if}
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if scenario === 'held-flick-scroll'}
  <Drawer.Root open {onOpenChange} swipeDirection="down">
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport>
        <Drawer.Popup data-testid="popup">
          <div data-testid="scroll" style="overflow-y: auto; max-height: 40px">
            <div style="height: 120px">Scrollable content</div>
          </div>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if scenario === 'backdrop-swipe-strength'}
  <Drawer.Root defaultOpen {onOpenChange} swipeDirection="down">
    <Drawer.Portal keepMounted>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport data-testid="viewport">
        <Drawer.Popup data-testid="popup">Content</Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{/if}
