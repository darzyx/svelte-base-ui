<script lang="ts">
  import { Drawer } from '../../index.js';
  import { Menu } from '../../../menu/index.js';
  import { Toolbar } from '../../../toolbar/index.js';

  interface Props {
    scenario:
      | 'custom-id'
      | 'undefined-id'
      | 'keys-standalone'
      | 'keys-under-menu-root'
      | 'keys-toolbar'
      | 'keys-submenu';
    insideToolbar?: boolean;
  }

  let { scenario, insideToolbar = false }: Props = $props();
  let toolbarContainer = $state<HTMLDivElement | null>(null);
</script>

{#if scenario === 'custom-id'}
  <Drawer.Root>
    <Drawer.Trigger>Open</Drawer.Trigger>
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup id="custom-popup" />
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if scenario === 'undefined-id'}
  <Drawer.Root>
    <Drawer.Trigger>Open</Drawer.Trigger>
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup id={undefined} />
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if scenario === 'keys-standalone'}
  <Drawer.Root open>
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup>
          <textarea aria-label="Editor"></textarea>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if scenario === 'keys-under-menu-root'}
  <Menu.Root>
    <Drawer.Root open>
      <Drawer.Portal>
        <Drawer.Viewport>
          <Drawer.Popup>
            <textarea aria-label="Editor"></textarea>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  </Menu.Root>
{:else if scenario === 'keys-toolbar'}
  <Toolbar.Root>
    <Toolbar.Button>First</Toolbar.Button>
    <Drawer.Root modal={false}>
      <Toolbar.Button>
        {#snippet render(toolbarProps)}
          <Drawer.Trigger {...toolbarProps}>Open</Drawer.Trigger>
        {/snippet}
      </Toolbar.Button>
      <Drawer.Portal container={insideToolbar ? toolbarContainer : undefined}>
        <Drawer.Viewport>
          <Drawer.Popup>
            <textarea aria-label="Editor"></textarea>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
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
                  <Drawer.Root open modal={false}>
                    <Drawer.Portal>
                      <Drawer.Viewport>
                        <Drawer.Popup>
                          <textarea aria-label="Editor"></textarea>
                        </Drawer.Popup>
                      </Drawer.Viewport>
                    </Drawer.Portal>
                  </Drawer.Root>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{/if}
