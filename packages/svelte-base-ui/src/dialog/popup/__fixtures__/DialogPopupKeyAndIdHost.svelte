<script lang="ts">
  import { Dialog } from '../../index.js';
  import { AlertDialog } from '../../../alert-dialog/index.js';
  import { Menu } from '../../../menu/index.js';
  import { Toolbar } from '../../../toolbar/index.js';

  interface Props {
    scenario:
      | 'undefined-id-dialog'
      | 'undefined-id-alert-dialog'
      | 'keys-standalone'
      | 'keys-under-menu-root'
      | 'keys-toolbar'
      | 'keys-submenu';
    insideToolbar?: boolean;
  }

  let { scenario, insideToolbar = false }: Props = $props();
  let toolbarContainer = $state<HTMLDivElement | null>(null);
</script>

{#if scenario === 'undefined-id-dialog'}
  <Dialog.Root>
    <Dialog.Trigger>Open</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Popup id={undefined} />
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'undefined-id-alert-dialog'}
  <AlertDialog.Root>
    <AlertDialog.Trigger>Open</AlertDialog.Trigger>
    <AlertDialog.Portal>
      <AlertDialog.Popup id={undefined} />
    </AlertDialog.Portal>
  </AlertDialog.Root>
{:else if scenario === 'keys-standalone'}
  <Dialog.Root open>
    <Dialog.Portal>
      <Dialog.Viewport>
        <Dialog.Popup>
          <textarea aria-label="Editor"></textarea>
        </Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'keys-under-menu-root'}
  <Menu.Root>
    <Dialog.Root open>
      <Dialog.Portal>
        <Dialog.Viewport>
          <Dialog.Popup>
            <textarea aria-label="Editor"></textarea>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  </Menu.Root>
{:else if scenario === 'keys-toolbar'}
  <Toolbar.Root>
    <Toolbar.Button>First</Toolbar.Button>
    <Dialog.Root modal={false}>
      <Toolbar.Button>
        {#snippet render(toolbarProps)}
          <Dialog.Trigger {...toolbarProps}>Open</Dialog.Trigger>
        {/snippet}
      </Toolbar.Button>
      <Dialog.Portal container={insideToolbar ? toolbarContainer : undefined}>
        <Dialog.Viewport>
          <Dialog.Popup>
            <textarea aria-label="Editor"></textarea>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
    <Toolbar.Button>Last</Toolbar.Button>
    <div bind:this={toolbarContainer}></div>
  </Toolbar.Root>
{:else if scenario === 'keys-submenu'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.SubmenuRoot defaultOpen>
            <Menu.SubmenuTrigger>More</Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup>
                  <Menu.Item>Item</Menu.Item>
                  <Dialog.Root open modal={false}>
                    <Dialog.Portal>
                      <Dialog.Viewport>
                        <Dialog.Popup>
                          <textarea aria-label="Editor"></textarea>
                        </Dialog.Popup>
                      </Dialog.Viewport>
                    </Dialog.Portal>
                  </Dialog.Root>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{/if}
