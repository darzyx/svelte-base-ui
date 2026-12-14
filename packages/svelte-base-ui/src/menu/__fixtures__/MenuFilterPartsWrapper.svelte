<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Menu } from '../index.js';

  let {
    mode = 'popup',
    defaultValue = '',
    withInput = true,
    children,
  }: {
    mode?:
      | 'root'
      | 'popup'
      | 'list'
      | 'positioner'
      | 'portal'
      | 'radio-group'
      | 'submenu-root';
    defaultValue?: string;
    withInput?: boolean;
    children?: Snippet;
  } = $props();
</script>

<Menu.FilterProvider {defaultValue}>
  {#if mode === 'root'}
    <Menu.Root>
      {@render children?.()}
    </Menu.Root>
  {:else if mode === 'portal'}
    <Menu.Root open>
      <Menu.Portal>
        {@render children?.()}
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter" />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  {:else if mode === 'positioner'}
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          {@render children?.()}
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  {:else if mode === 'popup'}
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            {#if withInput}
              <Menu.Input aria-label="Filter" />
            {/if}
            {@render children?.()}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  {:else if mode === 'list'}
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter" />
            <Menu.List>
              {@render children?.()}
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  {:else if mode === 'radio-group'}
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter" />
            <Menu.List>
              <Menu.RadioGroup defaultValue="value">
                {@render children?.()}
              </Menu.RadioGroup>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  {:else if mode === 'submenu-root'}
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter" />
            <Menu.List>
              <Menu.FilterProvider>
                <Menu.SubmenuRoot>
                  {@render children?.()}
                </Menu.SubmenuRoot>
              </Menu.FilterProvider>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  {/if}
</Menu.FilterProvider>
