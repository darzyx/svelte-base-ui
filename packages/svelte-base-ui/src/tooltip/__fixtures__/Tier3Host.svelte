<script lang="ts">
  import { Tooltip } from '../index.js';
  import { PreviewCard } from '../../preview-card/index.js';
  import { Dialog } from '../../dialog/index.js';
  import { AlertDialog } from '../../alert-dialog/index.js';
  import { Drawer } from '../../drawer/index.js';
  import { Toast, createToastManager } from '../../toast/index.js';
  import ToastListFixture from './ToastListFixture.svelte';

  export interface Tier3HostProps {
    mode?:
      'tooltip' | 'preview-card' | 'dialog' | 'nested-dialog' | 'alert-dialog' | 'drawer' | 'toast';
    defaultOpen?: boolean;
    delay?: number;
    toastManager?: ReturnType<typeof createToastManager>;
    toastTimeout?: number;
    toastLimit?: number;
    onOpenChange?: (open: boolean, details: any) => void;
  }

  let {
    mode = 'dialog',
    defaultOpen = false,
    delay = 0,
    toastManager,
    toastTimeout = 5000,
    toastLimit = 3,
    onOpenChange,
  }: Tier3HostProps = $props();
</script>

{#if mode === 'tooltip'}
  <Tooltip.Provider {delay} closeDelay={0}>
    <Tooltip.Root {defaultOpen} {onOpenChange}>
      <Tooltip.Trigger data-testid="tooltip-trigger">Hover me</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner data-testid="tooltip-positioner">
          <Tooltip.Popup data-testid="tooltip-popup">
            <Tooltip.Arrow data-testid="tooltip-arrow" />
            Tooltip hint
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  </Tooltip.Provider>
{:else if mode === 'preview-card'}
  <PreviewCard.Root {defaultOpen} {onOpenChange}>
    <PreviewCard.Trigger href="#preview" {delay} closeDelay={0} data-testid="pc-trigger">
      Preview Link
    </PreviewCard.Trigger>
    <PreviewCard.Portal>
      <PreviewCard.Backdrop data-testid="pc-backdrop" />
      <PreviewCard.Positioner data-testid="pc-positioner">
        <PreviewCard.Popup data-testid="pc-popup">
          <PreviewCard.Arrow data-testid="pc-arrow" />
          Preview details
        </PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  </PreviewCard.Root>
{:else if mode === 'dialog'}
  <Dialog.Root {defaultOpen} {onOpenChange}>
    <Dialog.Trigger data-testid="dialog-trigger">Open Dialog</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Backdrop data-testid="dialog-backdrop" />
      <Dialog.Viewport data-testid="dialog-viewport">
        <Dialog.Popup data-testid="dialog-popup">
          <Dialog.Title data-testid="dialog-title">Dialog Title</Dialog.Title>
          <Dialog.Description data-testid="dialog-desc">Dialog Description</Dialog.Description>
          <Dialog.Close data-testid="dialog-close">Close</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Portal>
  </Dialog.Root>
{:else if mode === 'nested-dialog'}
  <Dialog.Root defaultOpen>
    <Dialog.Trigger data-testid="outer-trigger">Outer</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Backdrop data-testid="outer-backdrop" />
      <Dialog.Popup data-testid="outer-popup">
        <Dialog.Title>Outer Dialog</Dialog.Title>
        <Dialog.Root defaultOpen>
          <Dialog.Trigger data-testid="inner-trigger">Inner</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Backdrop data-testid="inner-backdrop" />
            <Dialog.Popup data-testid="inner-popup">
              <Dialog.Title>Inner Dialog</Dialog.Title>
              <Dialog.Close data-testid="inner-close">Close Inner</Dialog.Close>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if mode === 'alert-dialog'}
  <AlertDialog.Root {defaultOpen} {onOpenChange}>
    <AlertDialog.Trigger data-testid="ad-trigger">Delete</AlertDialog.Trigger>
    <AlertDialog.Portal>
      <AlertDialog.Backdrop data-testid="ad-backdrop" />
      <AlertDialog.Viewport>
        <AlertDialog.Popup
          data-testid="ad-popup"
          style="position: fixed; top: 40px; left: 40px; z-index: 1;"
        >
          <AlertDialog.Title data-testid="ad-title">Confirm delete</AlertDialog.Title>
          <AlertDialog.Description data-testid="ad-desc">Cannot undo.</AlertDialog.Description>
          <AlertDialog.Close data-testid="ad-close">Cancel</AlertDialog.Close>
        </AlertDialog.Popup>
      </AlertDialog.Viewport>
    </AlertDialog.Portal>
  </AlertDialog.Root>
{:else if mode === 'drawer'}
  <Drawer.Provider>
    <Drawer.IndentBackground data-testid="drawer-indent-bg">
      <Drawer.Indent data-testid="drawer-indent">
        <Drawer.Root {defaultOpen} {onOpenChange} swipeDirection="down">
          <Drawer.Trigger data-testid="drawer-trigger">Open Drawer</Drawer.Trigger>
          <Drawer.SwipeArea data-testid="drawer-swipe-area" />
          <Drawer.Portal>
            <Drawer.Backdrop data-testid="drawer-backdrop" />
            <Drawer.Viewport>
              <Drawer.Popup data-testid="drawer-popup">
                <Drawer.Content data-testid="drawer-content">
                  <Drawer.Title data-testid="drawer-title">Drawer Title</Drawer.Title>
                  <Drawer.Description data-testid="drawer-desc">Drawer Body</Drawer.Description>
                  <Drawer.Close data-testid="drawer-close">Close Drawer</Drawer.Close>
                </Drawer.Content>
              </Drawer.Popup>
            </Drawer.Viewport>
          </Drawer.Portal>
        </Drawer.Root>
      </Drawer.Indent>
    </Drawer.IndentBackground>
  </Drawer.Provider>
{:else if mode === 'toast'}
  <Toast.Provider timeout={toastTimeout} limit={toastLimit} {toastManager}>
    <ToastListFixture />
  </Toast.Provider>
{/if}
