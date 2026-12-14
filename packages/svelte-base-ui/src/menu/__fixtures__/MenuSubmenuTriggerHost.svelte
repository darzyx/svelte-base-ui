<script lang="ts">
  import { DirectionProvider } from '../../direction-provider/index.js';
  import { Menu } from '../index.js';
  import SubmenuStoreProbe from './SubmenuStoreProbe.svelte';
  import type { MenuStore } from '../store/MenuStore.svelte.js';

  let {
    scenario,
    direction = 'ltr',
    id = 'first',
    disabled = false,
    openOnHover = true,
    delay = 100,
    shadowContainer,
    onStore,
    onSubmenuOpenChange,
  }: {
    scenario: string;
    direction?: 'ltr' | 'rtl';
    id?: string;
    disabled?: boolean;
    openOnHover?: boolean;
    delay?: number;
    shadowContainer?: HTMLElement | ShadowRoot | null;
    onStore?: (store: MenuStore<any>) => void;
    onSubmenuOpenChange?: (open: boolean, details: any) => void;
  } = $props();
</script>

{#if scenario === 'basic'}
  <Menu.Root>
    <Menu.Trigger>Actions</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup data-testid="parent-menu">
          <Menu.SubmenuRoot onOpenChange={onSubmenuOpenChange}>
            <Menu.SubmenuTrigger data-testid="submenu-trigger" {openOnHover} {delay} {disabled}>
              More
            </Menu.SubmenuTrigger>
            <Menu.Portal container={shadowContainer}>
              <Menu.Positioner>
                <Menu.Popup data-testid="submenu">
                  <Menu.Item>Alpha</Menu.Item>
                  <Menu.Item>Beta</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
          <Menu.Item>Play Next</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'default-open'}
  <Menu.Root defaultOpen>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup data-testid="parent-menu">
          <Menu.SubmenuRoot>
            <Menu.SubmenuTrigger>More</Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup data-testid="submenu">
                  <Menu.Item>Alpha</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'id-change'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.SubmenuRoot>
            {#if onStore}
              <SubmenuStoreProbe {onStore} />
            {/if}
            <Menu.SubmenuTrigger {id}>More</Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup>
                  <Menu.Item>Monthly</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'orphan-trigger'}
  <Menu.SubmenuTrigger>More</Menu.SubmenuTrigger>
{:else if scenario === 'orphan-root'}
  <Menu.SubmenuRoot>
    <Menu.SubmenuTrigger>More</Menu.SubmenuTrigger>
  </Menu.SubmenuRoot>
{:else if scenario === 'direction'}
  <DirectionProvider {direction}>
    <Menu.Root open>
      <Menu.Trigger>Open menu</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Item>1</Menu.Item>
            <Menu.SubmenuRoot>
              <Menu.SubmenuTrigger>2</Menu.SubmenuTrigger>
              <Menu.Portal>
                <Menu.Positioner>
                  <Menu.Popup>
                    <Menu.Item>2.1</Menu.Item>
                    <Menu.Item>2.2</Menu.Item>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.SubmenuRoot>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </DirectionProvider>
{:else if scenario === 'label-typeahead'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Alpha</Menu.Item>
          <Menu.SubmenuRoot>
            <Menu.SubmenuTrigger data-testid="submenu-trigger" label="Reports">
              More
            </Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup>
                  <Menu.Item>Monthly</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'disabled'}
  <Menu.Root open>
    <Menu.Trigger>Open menu</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>1</Menu.Item>
          <Menu.SubmenuRoot>
            <Menu.SubmenuTrigger disabled {delay}>Open submenu</Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup data-testid="submenu-popup">
                  <Menu.Item>2.1</Menu.Item>
                  <Menu.Item>2.2</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'disabled-rendered-element'}
  <Menu.Root open>
    <Menu.Trigger>Open menu</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>1</Menu.Item>
          <Menu.SubmenuRoot>
            <Menu.SubmenuTrigger nativeButton>
              {#snippet render(props)}
                <button {...props} type="button" disabled={true}>Open submenu</button>
              {/snippet}
            </Menu.SubmenuTrigger>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'descendant-press'}
  <Menu.Root>
    <Menu.Trigger>Open menu</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.SubmenuRoot onOpenChange={onSubmenuOpenChange}>
            <Menu.SubmenuTrigger data-testid="submenu-trigger">
              More <span data-testid="icon">▸</span>
            </Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup data-testid="submenu">
                  <Menu.Item>Alpha</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'filter-submenu-sr' || scenario === 'filter-submenu-sr-keep-mounted'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Open menu</Menu.Trigger>
      <Menu.Portal keepMounted={scenario === 'filter-submenu-sr-keep-mounted'}>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Share</Menu.Item>
              <Menu.FilterProvider>
                <Menu.SubmenuRoot>
                  <Menu.SubmenuTrigger data-testid="submenu-trigger">More</Menu.SubmenuTrigger>
                  <Menu.Portal keepMounted={scenario === 'filter-submenu-sr-keep-mounted'}>
                    <Menu.Positioner>
                      <Menu.Popup data-testid="submenu">
                        <Menu.Input aria-label="Filter more" />
                        <Menu.List>
                          <Menu.Item>Alpha</Menu.Item>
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
