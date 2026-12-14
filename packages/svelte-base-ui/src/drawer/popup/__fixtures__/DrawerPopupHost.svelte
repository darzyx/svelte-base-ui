<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { AlertDialog } from '../../../alert-dialog/index.js';
  import { Dialog } from '../../../dialog/index.js';
  import { Drawer } from '../../index.js';
  import DrawerPopupHeightProbe from './DrawerPopupHeightProbe.svelte';
  import DrawerChildMethodProbe from './DrawerChildMethodProbe.svelte';

  let {
    mode,
    onKeyDown,
    getPopupHeight = () => 100,
    showPopup = true,
    childOpen = false,
    onPassiveEffect,
    onFrontmostHeight,
    onNestedPresence,
    handle,
    styleText = '',
  }: {
    mode:
      | 'no-viewport'
      | 'default-focus'
      | 'initial-focus-false'
      | 'composite-keys'
      | 'upward-snap'
      | 'nested-stretch'
      | 'empty-render'
      | 'unmount-resize'
      | 'nested-border-height'
      | 'before-passive'
      | 'closed-handle-sibling'
      | 'dialog-inside-nested'
      | 'alert-dialog-inside-nested'
      | 'close-clears-nested'
      | 'exit-clears-nested'
      | 'fixed-height-close'
      | 'fixed-height-reopen';
    onKeyDown?: (event: KeyboardEvent) => void;
    getPopupHeight?: () => number;
    showPopup?: boolean;
    childOpen?: boolean;
    onPassiveEffect?: (open: boolean) => void;
    onFrontmostHeight?: (height: number) => void;
    onNestedPresence?: (present: boolean) => void;
    handle?: ReturnType<typeof Drawer.createHandle>;
    styleText?: string;
  } = $props();

  const setViewport400: Attachment<HTMLElement> = (node) => {
    Object.defineProperty(node, 'offsetHeight', { configurable: true, get: () => 400 });
  };

  const setPopup300: Attachment<HTMLElement> = (node) => {
    Object.defineProperty(node, 'offsetHeight', { configurable: true, get: () => 300 });
  };

  const setDynamicPopupHeight: Attachment<HTMLElement> = (node) => {
    Object.defineProperty(node, 'offsetHeight', { configurable: true, get: () => getPopupHeight() });
  };

  const setChild100: Attachment<HTMLElement> = (node) => {
    Object.defineProperty(node, 'offsetHeight', { configurable: true, value: 100 });
  };

  $effect(() => {
    if (mode === 'before-passive') {
      onPassiveEffect?.(childOpen);
    }
  });
</script>

{#if styleText}
  {@html `<style>${styleText}</style>`}
{/if}

{#if mode === 'no-viewport'}
  <Drawer.Root open>
    <Drawer.Portal>
      <Drawer.Popup>Drawer</Drawer.Popup>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'default-focus'}
  <div>
    <input />
    <Drawer.Root modal={false}>
      <Drawer.Trigger>Open</Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Viewport>
          <Drawer.Popup data-testid="popup">
            <input data-testid="popup-input" />
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  </div>
{:else if mode === 'initial-focus-false'}
  <Drawer.Root modal={false}>
    <Drawer.Trigger>Open</Drawer.Trigger>
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup initialFocus={false}>Drawer</Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'composite-keys'}
  <Drawer.Root open modal={false}>
    <Drawer.Portal>
      <Drawer.Viewport onkeydown={onKeyDown}>
        <Drawer.Popup>
          <input aria-label="Field" />
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'upward-snap'}
  <Drawer.Root
    defaultSnapPoint="100px"
    open
    modal={false}
    snapPoints={['100px', '300px']}
    swipeDirection="up"
  >
    <Drawer.Portal>
      <Drawer.Viewport {@attach setViewport400}>
        <Drawer.Popup data-testid="popup" {@attach setPopup300}>Drawer</Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'nested-stretch'}
  <Drawer.Root open modal={false}>
    <DrawerPopupHeightProbe />
    <Drawer.Portal>
      <Drawer.Viewport {@attach setViewport400}>
        <Drawer.Popup {@attach setDynamicPopupHeight}>Drawer</Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'empty-render'}
  {#snippet emptyRender()}{/snippet}
  <Drawer.Root open modal={false}>
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup render={emptyRender}>Drawer</Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'unmount-resize'}
  <Drawer.Root open modal={false}>
    <Drawer.Portal>
      <Drawer.Viewport>
        {#if showPopup}
          <Drawer.Popup data-testid="popup">Drawer</Drawer.Popup>
        {/if}
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'nested-border-height'}
  <Drawer.Root open>
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup data-testid="parent-popup">
          <Drawer.Root open>
            <Drawer.Portal>
              <Drawer.Viewport>
                <Drawer.Popup
                  data-testid="child-popup"
                  style={{
                    height: '100px',
                    borderTop: '2px solid transparent',
                    borderBottom: '2px solid transparent',
                  }}
                >
                  <div style="height: 10px;">Child drawer</div>
                </Drawer.Popup>
              </Drawer.Viewport>
            </Drawer.Portal>
          </Drawer.Root>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'before-passive'}
  <Drawer.Root defaultOpen modal={false}>
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup data-testid="parent-popup">
          <Drawer.Root open={childOpen} modal={false}>
            <DrawerChildMethodProbe
              onFrontmostHeight={(h) => onFrontmostHeight?.(h)}
              onNestedPresence={(p) => onNestedPresence?.(p)}
            />
            <Drawer.Portal keepMounted>
              <Drawer.Viewport>
                <Drawer.Popup initialFocus={false} {@attach setChild100}>
                  Child drawer
                </Drawer.Popup>
              </Drawer.Viewport>
            </Drawer.Portal>
          </Drawer.Root>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'closed-handle-sibling'}
  <Drawer.Root open modal={false}>
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup data-testid="parent-popup">
          <Drawer.Root open modal={false}>
            <Drawer.Portal>
              <Drawer.Viewport>
                <Drawer.Popup>Open child</Drawer.Popup>
              </Drawer.Viewport>
            </Drawer.Portal>
          </Drawer.Root>
          <Drawer.Root {handle} modal={false}>
            <Drawer.Portal>
              <Drawer.Viewport>
                <Drawer.Popup>Closed child</Drawer.Popup>
              </Drawer.Viewport>
            </Drawer.Portal>
          </Drawer.Root>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'dialog-inside-nested'}
  <Drawer.Root open modal={false}>
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup data-testid="parent-popup">
          <Drawer.Root open modal={false}>
            <Drawer.Portal>
              <Drawer.Viewport>
                <Drawer.Popup data-testid="child-popup">
                  <Dialog.Root modal={false}>
                    <Dialog.Trigger>Open dialog</Dialog.Trigger>
                    <Dialog.Portal>
                      <Dialog.Popup data-testid="dialog-popup">Dialog</Dialog.Popup>
                    </Dialog.Portal>
                  </Dialog.Root>
                </Drawer.Popup>
              </Drawer.Viewport>
            </Drawer.Portal>
          </Drawer.Root>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'alert-dialog-inside-nested'}
  <Drawer.Root open modal={false}>
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup data-testid="parent-popup">
          <Drawer.Root open modal={false}>
            <Drawer.Portal>
              <Drawer.Viewport>
                <Drawer.Popup data-testid="child-popup">
                  <AlertDialog.Root>
                    <AlertDialog.Trigger>Open alert dialog</AlertDialog.Trigger>
                    <AlertDialog.Portal>
                      <AlertDialog.Popup data-testid="alert-dialog-popup">
                        Alert dialog
                        <AlertDialog.Close>Close alert dialog</AlertDialog.Close>
                      </AlertDialog.Popup>
                    </AlertDialog.Portal>
                  </AlertDialog.Root>
                </Drawer.Popup>
              </Drawer.Viewport>
            </Drawer.Portal>
          </Drawer.Root>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'close-clears-nested'}
  <Drawer.Root open modal={false}>
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup data-testid="parent-popup">
          <Drawer.Root modal={false}>
            <Drawer.Trigger>Open nested drawer</Drawer.Trigger>
            <Drawer.Portal keepMounted>
              <Drawer.Viewport>
                <Drawer.Popup data-testid="child-popup">
                  <Drawer.Close>Close nested drawer</Drawer.Close>
                </Drawer.Popup>
              </Drawer.Viewport>
            </Drawer.Portal>
          </Drawer.Root>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'exit-clears-nested'}
  <Drawer.Root open modal={false}>
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup data-testid="parent-popup">
          <Drawer.Root defaultOpen modal={false}>
            <Drawer.Portal>
              <Drawer.Viewport>
                <Drawer.Popup class="animation-test-child-popup" data-testid="child-popup">
                  <Drawer.Close>Close nested drawer</Drawer.Close>
                </Drawer.Popup>
              </Drawer.Viewport>
            </Drawer.Portal>
          </Drawer.Root>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'fixed-height-close'}
  <Drawer.Root open modal={false}>
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup class="animation-test-parent-popup" data-testid="parent-popup">
          <div class="animation-test-parent-content"></div>
          <Drawer.Root modal={false}>
            <Drawer.Trigger>Open nested drawer</Drawer.Trigger>
            <Drawer.Portal>
              <Drawer.Viewport>
                <Drawer.Popup class="animation-test-child-popup" data-testid="child-popup">
                  <div class="animation-test-child-content"></div>
                  <Drawer.Close>Close nested drawer</Drawer.Close>
                </Drawer.Popup>
              </Drawer.Viewport>
            </Drawer.Portal>
          </Drawer.Root>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'fixed-height-reopen'}
  <Drawer.Root open modal={false}>
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup class="animation-test-parent-popup" data-testid="parent-popup">
          <div class="animation-test-parent-content"></div>
          <Drawer.Root modal={false}>
            <Drawer.Trigger>Open nested drawer</Drawer.Trigger>
            <Drawer.Portal>
              <Drawer.Viewport>
                <Drawer.Popup data-testid="child-popup">
                  <div class="animation-test-child-content"></div>
                  <Drawer.Close>Close nested drawer</Drawer.Close>
                </Drawer.Popup>
              </Drawer.Viewport>
            </Drawer.Portal>
          </Drawer.Root>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{/if}
