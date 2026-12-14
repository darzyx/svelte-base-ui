<script lang="ts">
  import { Menu } from '../index.js';
  import type {
    MenuFilterProviderChangeEventDetails,
    MenuRootChangeEventDetails,
  } from '../types.js';

  type Scenario =
    | 'exit-keys'
    | 'exit-typing'
    | 'pointer-close'
    | 'submenu-exit-update'
    | 'filterable-submenu'
    | 'nested-filter-submenu'
    | 'hover-menu'
    | 'tap-then-mouse';

  let {
    scenario,
    defaultValue = '',
    onOpenChange,
    onValueChange,
    submenuOpen = $bindable<boolean | undefined>(),
    submenuItems = ['Apple', 'Banana'],
  }: {
    scenario: Scenario;
    defaultValue?: string;
    onOpenChange?: (open: boolean, details: MenuRootChangeEventDetails) => void;
    onValueChange?: (value: string, details: MenuFilterProviderChangeEventDetails) => void;
    submenuOpen?: boolean;
    submenuItems?: string[];
  } = $props();
</script>

{#if scenario === 'exit-keys'}
  <style>
    .filter-menu-exit-test[data-ending-style] {
      animation: filter-menu-exit-test 10s linear;
    }
    @keyframes filter-menu-exit-test {
      from {
        opacity: 1;
      }
      to {
        opacity: 0;
      }
    }
  </style>
  <Menu.FilterProvider>
    <Menu.Root {onOpenChange}>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup class="filter-menu-exit-test">
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'exit-typing'}
  <style>
    .filter-menu-exit-typing-test[data-ending-style] {
      animation: filter-menu-exit-typing-test 10s linear;
    }
    @keyframes filter-menu-exit-typing-test {
      from {
        opacity: 1;
      }
      to {
        opacity: 0;
      }
    }
  </style>
  <Menu.FilterProvider {defaultValue} {onValueChange}>
    <Menu.Root>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup class="filter-menu-exit-typing-test">
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
              <Menu.Item>Delete</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'pointer-close'}
  <style>
    @keyframes filter-menu-pointer-close-test {
      to {
        opacity: 0;
      }
    }
    .filter-menu-pointer-close-test[data-ending-style] {
      animation: filter-menu-pointer-close-test 10s linear;
    }
  </style>
  <Menu.FilterProvider>
    <Menu.Root>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup data-testid="popup" class="filter-menu-pointer-close-test">
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'submenu-exit-update'}
  <style>
    @keyframes filter-menu-close-test {
      to {
        opacity: 0;
      }
    }
    .filter-menu-close-test[data-ending-style] {
      animation: filter-menu-close-test 10s linear;
    }
  </style>
  <Menu.Root defaultOpen>
    <Menu.Trigger>Actions</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.FilterProvider>
            <Menu.SubmenuRoot bind:open={submenuOpen}>
              <Menu.SubmenuTrigger>Fruit</Menu.SubmenuTrigger>
              <Menu.Portal>
                <Menu.Positioner>
                  <Menu.Popup data-testid="popup" class="filter-menu-close-test">
                    <Menu.Input aria-label="Filter fruit" />
                    <Menu.List>
                      {#each submenuItems as item (item)}
                        <Menu.Item>{item}</Menu.Item>
                      {/each}
                    </Menu.List>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.SubmenuRoot>
          </Menu.FilterProvider>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'filterable-submenu'}
  <Menu.Root defaultOpen>
    <Menu.Trigger>Actions</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Rename</Menu.Item>
          <Menu.FilterProvider>
            <Menu.SubmenuRoot>
              <Menu.SubmenuTrigger delay={0}>Move to folder</Menu.SubmenuTrigger>
              <Menu.Portal>
                <Menu.Positioner>
                  <Menu.Popup>
                    <Menu.Input aria-label="Filter folders" />
                    <Menu.List>
                      <Menu.Item>Documents</Menu.Item>
                      <Menu.Item>Downloads</Menu.Item>
                    </Menu.List>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.SubmenuRoot>
          </Menu.FilterProvider>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'nested-filter-submenu'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.FilterProvider>
                <Menu.SubmenuRoot>
                  <Menu.SubmenuTrigger delay={0}>Move to folder</Menu.SubmenuTrigger>
                  <Menu.Portal>
                    <Menu.Positioner>
                      <Menu.Popup>
                        <Menu.Input aria-label="Filter folders" />
                        <Menu.List>
                          <Menu.Item>Documents</Menu.Item>
                        </Menu.List>
                      </Menu.Popup>
                    </Menu.Positioner>
                  </Menu.Portal>
                </Menu.SubmenuRoot>
              </Menu.FilterProvider>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'hover-menu'}
  <Menu.FilterProvider>
    <Menu.Root>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={8}>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
              <Menu.Item>Duplicate</Menu.Item>
              <Menu.FilterProvider>
                <Menu.SubmenuRoot>
                  <Menu.SubmenuTrigger delay={0}>Share</Menu.SubmenuTrigger>
                  <Menu.Portal>
                    <Menu.Positioner sideOffset={4}>
                      <Menu.Popup>
                        <Menu.Input aria-label="Filter sharing options" />
                        <Menu.List>
                          <Menu.Item>Email</Menu.Item>
                        </Menu.List>
                      </Menu.Popup>
                    </Menu.Positioner>
                  </Menu.Portal>
                </Menu.SubmenuRoot>
              </Menu.FilterProvider>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'tap-then-mouse'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.FilterProvider>
                <Menu.SubmenuRoot>
                  <Menu.SubmenuTrigger delay={0} closeDelay={1000}>
                    Move to folder
                  </Menu.SubmenuTrigger>
                  <Menu.Portal>
                    <Menu.Positioner>
                      <Menu.Popup>
                        <Menu.Input aria-label="Filter folders" />
                        <Menu.List>
                          <Menu.Item>Documents</Menu.Item>
                        </Menu.List>
                      </Menu.Popup>
                    </Menu.Positioner>
                  </Menu.Portal>
                </Menu.SubmenuRoot>
              </Menu.FilterProvider>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{/if}
