<script lang="ts">
  import { DirectionProvider } from '../../direction-provider/index.js';
  import { Dialog } from '../../dialog/index.js';
  import { ScrollArea } from '../../scroll-area/index.js';
  import { Menu } from '../index.js';
  import type {
    MenuFilterProviderChangeEventDetails,
    MenuFilterProviderOptions,
    MenuRootChangeEventDetails,
  } from '../types.js';

  type Scenario =
    | 'opening-with-query'
    | 'basic-actions'
    | 'auto-highlight-default'
    | 'custom-id-items'
    | 'auto-highlight-always'
    | 'auto-highlight-google'
    | 'auto-highlight-open-2'
    | 'dialog-command-palette'
    | 'auto-highlight-clear'
    | 'auto-highlight-activate'
    | 'inline-filter-preview'
    | 'dynamic-count'
    | 'controlled-query'
    | 'submenu-auto-highlight-always'
    | 'tab-past-menu'
    | 'locale-tr'
    | 'caret-rename'
    | 'caret-empty'
    | 'caret-auto'
    | 'caret-nav'
    | 'home-end-list'
    | 'hide-group'
    | 'tab-filterable-submenu'
    | 'tab-pointer-filterable-submenu'
    | 'click-filterable-submenu'
    | 'filterable-submenu-ordinary-parent'
    | 'parent-nav-menu'
    | 'reset-once-on-close'
    | 'cancel-query-change'
    | 'controlled-replace-positional'
    | 'detached-trigger'
    | 'custom-trigger-render-id'
    | 'explicit-popup-label'
    | 'explicit-popup-render-label'
    | 'release-popup-id'
    | 'nested-filter-submenu-kb'
    | 'nested-filter-submenu-caret'
    | 'nested-filter-submenu-rtl'
    | 'nested-filter-submenu-escape'
    | 'controlled-submenu-outside-focus'
    | 'submenu-from-filterable-submenu'
    | 'submenu-enter-key'
    | 'stale-submenu-cross-axis'
    | 'hover-submenu-close-virtual'
    | 'hover-plain-submenu-enter'
    | 'filter-and-select'
    | 'ime-enter'
    | 'ime-submenu-nav'
    | 'disabled-root'
    | 'updated-custom-filter'
    | 'filter-non-filterable-submenu-trigger'
    | 'filter-submenu-trigger-label'
    | 'filter-plain-submenu-trigger'
    | 'tab-order-plain-and-submenu'
    | 'retain-parent-highlight-pointer'
    | 'close-submenu-when-filtered-out'
    | 'keep-submenu-trigger-when-cancel-close'
    | 'filter-item-variants'
    | 'preserve-uncontrolled-checkbox';

  let {
    scenario,
    trackedNodes,
    autoHighlight = false,
    controlledValue = '',
    count = 1,
    loopFocus = true,
    triggerLast = false,
    onDelete,
    onActivate,
    onValueChange,
    onAppleClick,
    onClick,
    submenuOpen = $bindable<boolean | undefined>(),
  }: {
    scenario: Scenario;
    trackedNodes?: { Rename: Set<Element>; Copy: Set<Element> };
    autoHighlight?: boolean | 'always';
    controlledValue?: string;
    count?: number;
    loopFocus?: boolean;
    triggerLast?: boolean;
    onDelete?: () => void;
    onActivate?: (label: string) => void;
    onValueChange?: (value: string, details: MenuFilterProviderChangeEventDetails) => void;
    onAppleClick?: () => void;
    onClick?: () => void;
    submenuOpen?: boolean;
  } = $props();

  let dialogOpen = $state(false);
  let highlightedLabel = $state<string | undefined>(undefined);
  let localQuery = $state('');
  let closeControlledOpen = $state(true);
  let customPopupId = $state(true);

  const startsWithFilter = (item: string, query: string) =>
    item.toLowerCase().startsWith(query);
  const endsWithFilter = (item: string, query: string) =>
    item.toLowerCase().endsWith(query);
  let activeFilter = $state<NonNullable<MenuFilterProviderOptions['filter']>>(startsWithFilter);

  const detachedHandle = Menu.createHandle();

  function trackSpan(label: 'Rename' | 'Copy') {
    return (node: HTMLSpanElement) => {
      trackedNodes?.[label].add(node);
    };
  }
</script>

{#if scenario === 'opening-with-query'}
  <Menu.FilterProvider defaultValue="e">
    <Menu.Root>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>
                <span {@attach trackSpan('Rename')}>Rename</span>
              </Menu.Item>
              <Menu.Item>
                <span {@attach trackSpan('Copy')}>Copy</span>
              </Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'basic-actions'}
  <Menu.FilterProvider>
    <Menu.Root>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'auto-highlight-default'}
  <Menu.FilterProvider autoHighlight>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
              <Menu.Item>Duplicate</Menu.Item>
              <Menu.Item>Delete</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'custom-id-items'}
  <Menu.FilterProvider autoHighlight="always" value={controlledValue} onValueChange={() => {}}>
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter fruit" />
            <Menu.List>
              <Menu.Item>
                {#snippet render(props)}
                  <div {...props} id="apple-item">Apple</div>
                {/snippet}
              </Menu.Item>
              <Menu.Item>
                {#snippet render(props)}
                  <div {...props} id="banana-item">Banana</div>
                {/snippet}
              </Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'auto-highlight-always'}
  <Menu.FilterProvider autoHighlight="always">
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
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
{:else if scenario === 'auto-highlight-google'}
  <Menu.FilterProvider {autoHighlight}>
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Google Calendar</Menu.Item>
              <Menu.Item>Google Chrome</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'auto-highlight-open-2'}
  <Menu.FilterProvider {autoHighlight}>
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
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
{:else if scenario === 'dialog-command-palette'}
  <Dialog.Root bind:open={dialogOpen}>
    <Dialog.Trigger>Open palette</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Popup aria-label="Command palette">
        <Menu.FilterProvider autoHighlight="always">
          <Menu.Root open>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup>
                  <Menu.Input aria-label="Search commands" />
                  <Dialog.Close>Close palette</Dialog.Close>
                  <ScrollArea.Root>
                    <ScrollArea.Viewport>
                      <ScrollArea.Content>
                        <Menu.List>
                          <Menu.Group>
                            <Menu.GroupLabel>Suggestions</Menu.GroupLabel>
                            <Menu.Item>Linear</Menu.Item>
                            <Menu.Item>Figma</Menu.Item>
                          </Menu.Group>
                        </Menu.List>
                      </ScrollArea.Content>
                    </ScrollArea.Viewport>
                    <ScrollArea.Scrollbar>
                      <ScrollArea.Thumb />
                    </ScrollArea.Scrollbar>
                  </ScrollArea.Root>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
        </Menu.FilterProvider>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'auto-highlight-clear'}
  <Menu.FilterProvider {autoHighlight}>
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.Clear aria-label="Clear filter" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
              <Menu.Item>Delete</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'auto-highlight-activate'}
  <Menu.FilterProvider autoHighlight>
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Duplicate</Menu.Item>
              <Menu.Item onclick={onDelete}>Delete</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'inline-filter-preview'}
  <Menu.FilterProvider
    autoHighlight="always"
    filter={(text, query) => text.includes(query)}
  >
    <Menu.Root
      defaultOpen
      onItemHighlighted={(_, details) => {
        highlightedLabel = details.label;
      }}
    >
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item onclick={() => onActivate?.('Rename')}>Rename</Menu.Item>
              <Menu.Item onclick={() => onActivate?.('Delete')}>Delete</Menu.Item>
            </Menu.List>
            <div data-testid="preview">{highlightedLabel}</div>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'dynamic-count'}
  <Menu.FilterProvider autoHighlight="always">
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Inbox ({count})</Menu.Item>
              <Menu.Item>Archive</Menu.Item>
              <Menu.Item>Delete</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'controlled-query'}
  <Menu.FilterProvider
    autoHighlight
    value={localQuery}
    onValueChange={(next) => {
      localQuery = next;
    }}
  >
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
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
{:else if scenario === 'submenu-auto-highlight-always'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.FilterProvider autoHighlight="always">
            <Menu.SubmenuRoot defaultOpen>
              <Menu.SubmenuTrigger>Move to</Menu.SubmenuTrigger>
              <Menu.Portal>
                <Menu.Positioner>
                  <Menu.Popup>
                    <Menu.Input aria-label="Filter destinations" />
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
{:else if scenario === 'tab-past-menu'}
  <div>
    <Menu.FilterProvider>
      <Menu.Root defaultOpen modal={false}>
        <Menu.Trigger>Actions</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup>
              <Menu.Input aria-label="Filter actions" />
              <Menu.List style={{ height: '1px', overflow: 'auto' }}>
                <Menu.Item style={{ height: '10px' }}>Rename</Menu.Item>
                <Menu.Item style={{ height: '10px' }}>Duplicate</Menu.Item>
              </Menu.List>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </Menu.FilterProvider>
    <input data-testid="after" />
  </div>
{:else if scenario === 'locale-tr'}
  <Menu.FilterProvider defaultValue="ı" locale="tr">
    <Menu.Root open>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Istanbul</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'caret-rename'}
  <Menu.FilterProvider defaultValue="rename">
    <Menu.Root open>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'caret-empty'}
  <Menu.FilterProvider>
    <Menu.Root open>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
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
{:else if scenario === 'caret-auto'}
  <Menu.FilterProvider autoHighlight>
    <Menu.Root open>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
              <Menu.Item>Remove</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'caret-nav'}
  <Menu.FilterProvider>
    <Menu.Root open>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
              <Menu.Item>Remove</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'home-end-list'}
  <Menu.FilterProvider>
    <Menu.Root open>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
              <Menu.Item>Duplicate</Menu.Item>
              <Menu.Item>Delete</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'hide-group'}
  <Menu.FilterProvider>
    <Menu.Root open>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Group data-testid="file-group">
                <Menu.GroupLabel>File</Menu.GroupLabel>
                <Menu.Item>Save</Menu.Item>
              </Menu.Group>
              <Menu.Group data-testid="manage-group">
                <Menu.GroupLabel>Manage</Menu.GroupLabel>
                <Menu.Item>Rename</Menu.Item>
              </Menu.Group>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'tab-filterable-submenu'}
  <div>
    <input />
    <Menu.FilterProvider>
      <Menu.Root defaultOpen modal={false}>
        <Menu.Trigger>Actions</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup>
              <Menu.Input aria-label="Filter actions" />
              <Menu.List>
                <Menu.FilterProvider>
                  <Menu.SubmenuRoot>
                    <Menu.SubmenuTrigger>Share</Menu.SubmenuTrigger>
                    <Menu.Portal>
                      <Menu.Positioner>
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
    <input data-testid="after" />
  </div>
{:else if scenario === 'tab-pointer-filterable-submenu'}
  <div>
    <style>
      .filter-popup {
        transition: opacity 50ms;
        opacity: 1;
      }
      .filter-popup[data-ending-style] {
        opacity: 0;
      }
    </style>
    <input />
    <Menu.FilterProvider>
      <Menu.Root modal={false}>
        <Menu.Trigger>Actions</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup class="filter-popup">
              <Menu.Input aria-label="Filter actions" />
              <Menu.List>
                <Menu.FilterProvider>
                  <Menu.SubmenuRoot>
                    <Menu.SubmenuTrigger openOnHover={false}>Share</Menu.SubmenuTrigger>
                    <Menu.Portal>
                      <Menu.Positioner>
                        <Menu.Popup class="filter-popup">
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
    <input data-testid="after" />
  </div>
{:else if scenario === 'click-filterable-submenu'}
  <Menu.FilterProvider>
    <Menu.Root>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.FilterProvider>
                <Menu.SubmenuRoot>
                  <Menu.SubmenuTrigger openOnHover={false}>Share</Menu.SubmenuTrigger>
                  <Menu.Portal>
                    <Menu.Positioner>
                      <Menu.Popup>
                        <Menu.Input aria-label="Filter sharing options" />
                        <Menu.List>
                          <Menu.Item>Email</Menu.Item>
                          <Menu.Item>Link</Menu.Item>
                        </Menu.List>
                      </Menu.Popup>
                    </Menu.Positioner>
                  </Menu.Portal>
                </Menu.SubmenuRoot>
              </Menu.FilterProvider>
              <Menu.Item>Delete</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'filterable-submenu-ordinary-parent'}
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
{:else if scenario === 'parent-nav-menu'}
  <Menu.Root defaultOpen {loopFocus}>
    <Menu.Trigger>Actions</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          {#if !triggerLast}
            <Menu.FilterProvider>
              <Menu.SubmenuRoot>
                <Menu.SubmenuTrigger>Move to folder</Menu.SubmenuTrigger>
              </Menu.SubmenuRoot>
            </Menu.FilterProvider>
          {/if}
          <Menu.Item disabled>Disabled</Menu.Item>
          <Menu.Item>Next</Menu.Item>
          {#if triggerLast}
            <Menu.FilterProvider>
              <Menu.SubmenuRoot>
                <Menu.SubmenuTrigger>Move to folder</Menu.SubmenuTrigger>
              </Menu.SubmenuRoot>
            </Menu.FilterProvider>
          {/if}
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'reset-once-on-close'}
  <button type="button" onclick={() => (closeControlledOpen = false)}>Close</button>
  <Menu.FilterProvider {onValueChange}>
    <Menu.Root open={closeControlledOpen} modal={false}>
      <Menu.Trigger>Fruit</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter fruit" />
            <Menu.List>
              <Menu.Item>Apple</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'cancel-query-change'}
  <Menu.FilterProvider
    defaultValue="app"
    onValueChange={(_, eventDetails) => eventDetails.cancel()}
  >
    <Menu.Root open>
      <Menu.Trigger>Fruit</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter fruit" />
            <Menu.Clear aria-label="Clear filter" />
            <Menu.List>
              <Menu.Item>Apple</Menu.Item>
              <Menu.Item>Banana</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'controlled-replace-positional'}
  <Menu.FilterProvider value={controlledValue} onValueChange={() => {}}>
    <Menu.Root open>
      <Menu.Trigger>Fruit</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter fruit" />
            <Menu.List>
              <Menu.Item onclick={onAppleClick}>Apple</Menu.Item>
              <Menu.Item>Banana</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'detached-trigger'}
  <Menu.FilterProvider>
    <Menu.Root handle={detachedHandle}>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter fruit" />
            <Menu.List data-testid="list">
              <Menu.Item>Apple</Menu.Item>
            </Menu.List>
            <Menu.Empty>No fruit found</Menu.Empty>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
  <Menu.Trigger id="fruit-trigger" handle={detachedHandle}>Fruit</Menu.Trigger>
{:else if scenario === 'custom-trigger-render-id'}
  <Menu.FilterProvider>
    <Menu.Root>
      <Menu.Trigger>
        {#snippet render(props)}
          <button {...props} id="custom-trigger">Fruit</button>
        {/snippet}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter fruit" />
            <Menu.List>
              <Menu.Item>Apple</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'explicit-popup-label'}
  <Menu.FilterProvider>
    <Menu.Root>
      <Menu.Trigger>Fruit</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup aria-label="Available commands">
            <Menu.Input aria-label="Filter fruit" />
            <Menu.List>
              <Menu.Item>Apple</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'explicit-popup-render-label'}
  <Menu.FilterProvider>
    <Menu.Root>
      <Menu.Trigger>Fruit</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            {#snippet render(props)}
              <section {...props} aria-label="Available commands">
                <Menu.Input aria-label="Filter fruit" />
                <Menu.List>
                  <Menu.Item>Apple</Menu.Item>
                </Menu.List>
              </section>
            {/snippet}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'release-popup-id'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Fruit</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup id={customPopupId ? 'custom-popup' : undefined}>
            <Menu.Input aria-label="Filter fruit" />
            <Menu.List>
              <Menu.Item>Apple</Menu.Item>
            </Menu.List>
            <button type="button" onclick={() => (customPopupId = false)}>Remove id</button>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'nested-filter-submenu-kb'}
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
                  <Menu.SubmenuTrigger>Move to folder</Menu.SubmenuTrigger>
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
              <Menu.Item>Delete</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'nested-filter-submenu-caret'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.FilterProvider {autoHighlight}>
                <Menu.SubmenuRoot>
                  <Menu.SubmenuTrigger>Move to folder</Menu.SubmenuTrigger>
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
{:else if scenario === 'nested-filter-submenu-rtl'}
  <DirectionProvider direction="rtl">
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
                    <Menu.SubmenuTrigger>Move to folder</Menu.SubmenuTrigger>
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
  </DirectionProvider>
{:else if scenario === 'nested-filter-submenu-escape'}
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
                  <Menu.SubmenuTrigger>Move to folder</Menu.SubmenuTrigger>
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
              <Menu.Item>Rename</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'controlled-submenu-outside-focus'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen modal={false}>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.FilterProvider>
                <Menu.SubmenuRoot bind:open={submenuOpen}>
                  <Menu.SubmenuTrigger>Move to folder</Menu.SubmenuTrigger>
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
  <button type="button">Outside</button>
{:else if scenario === 'submenu-from-filterable-submenu'}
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
                  <Menu.SubmenuTrigger>Move to folder</Menu.SubmenuTrigger>
                  <Menu.Portal>
                    <Menu.Positioner>
                      <Menu.Popup>
                        <Menu.Input aria-label="Filter folders" />
                        <Menu.List>
                          <Menu.SubmenuRoot>
                            <Menu.SubmenuTrigger>More folders</Menu.SubmenuTrigger>
                            <Menu.Portal>
                              <Menu.Positioner>
                                <Menu.Popup>
                                  <Menu.Item>Archive</Menu.Item>
                                </Menu.Popup>
                              </Menu.Positioner>
                            </Menu.Portal>
                          </Menu.SubmenuRoot>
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
{:else if scenario === 'submenu-enter-key'}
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
                  <Menu.SubmenuTrigger>Share</Menu.SubmenuTrigger>
                  <Menu.Portal>
                    <Menu.Positioner>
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
              <Menu.Item>Delete</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'stale-submenu-cross-axis'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
              <Menu.FilterProvider>
                <Menu.SubmenuRoot>
                  <Menu.SubmenuTrigger>Share</Menu.SubmenuTrigger>
                  <Menu.Portal>
                    <Menu.Positioner>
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
              <Menu.FilterProvider>
                <Menu.SubmenuRoot>
                  <Menu.SubmenuTrigger>Export</Menu.SubmenuTrigger>
                  <Menu.Portal>
                    <Menu.Positioner>
                      <Menu.Popup>
                        <Menu.Input aria-label="Filter export options" />
                        <Menu.List>
                          <Menu.Item>PDF</Menu.Item>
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
{:else if scenario === 'hover-submenu-close-virtual'}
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
{:else if scenario === 'hover-plain-submenu-enter'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.SubmenuRoot>
                <Menu.SubmenuTrigger delay={0}>Move to folder</Menu.SubmenuTrigger>
                <Menu.Portal>
                  <Menu.Positioner>
                    <Menu.Popup>
                      <Menu.Item>Documents</Menu.Item>
                      <Menu.Item>Downloads</Menu.Item>
                    </Menu.Popup>
                  </Menu.Positioner>
                </Menu.Portal>
              </Menu.SubmenuRoot>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'filter-and-select'}
  <Menu.FilterProvider>
    <Menu.Root>
      <Menu.Trigger>Fruit</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter fruit" />
            <Menu.List data-testid="list">
              <Menu.Item>Apple</Menu.Item>
              <Menu.Item onclick={onClick} closeOnClick={false}>Banana</Menu.Item>
            </Menu.List>
            <Menu.Empty>No fruit found</Menu.Empty>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'ime-enter'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item onclick={onClick}>Rename</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'ime-submenu-nav'}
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
                  <Menu.SubmenuTrigger openOnHover={false}>Move to folder</Menu.SubmenuTrigger>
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
{:else if scenario === 'disabled-root'}
  <Menu.FilterProvider defaultValue="a">
    <Menu.Root open disabled>
      <Menu.Trigger>Fruit</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter fruit" />
            <Menu.Clear aria-label="Clear filter" />
            <Menu.List>
              <Menu.Item>Apple</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'updated-custom-filter'}
  <button type="button" onclick={() => (activeFilter = endsWithFilter)}>Change filter</button>
  <Menu.FilterProvider filter={activeFilter} defaultValue="a">
    <Menu.Root bind:open={() => true, () => {}} modal={false}>
      <Menu.Trigger>Fruit</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter fruit" />
            <Menu.List>
              <Menu.Item>Apple</Menu.Item>
              <Menu.Item>Banana</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'filter-non-filterable-submenu-trigger'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
              <Menu.FilterProvider>
                <Menu.SubmenuRoot>
                  <Menu.SubmenuTrigger>Move to folder</Menu.SubmenuTrigger>
                  <Menu.Portal>
                    <Menu.Positioner>
                      <Menu.Popup>
                        <Menu.Item>Documents</Menu.Item>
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
{:else if scenario === 'filter-submenu-trigger-label'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
              <Menu.FilterProvider>
                <Menu.SubmenuRoot>
                  <Menu.SubmenuTrigger label="Move to directory">
                    Move to folder
                  </Menu.SubmenuTrigger>
                  <Menu.Portal>
                    <Menu.Positioner>
                      <Menu.Popup>
                        <Menu.Item>Documents</Menu.Item>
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
{:else if scenario === 'filter-plain-submenu-trigger'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
              <Menu.SubmenuRoot>
                <Menu.SubmenuTrigger>Move to folder</Menu.SubmenuTrigger>
                <Menu.Portal>
                  <Menu.Positioner>
                    <Menu.Popup>
                      <Menu.Item>Documents</Menu.Item>
                    </Menu.Popup>
                  </Menu.Positioner>
                </Menu.Portal>
              </Menu.SubmenuRoot>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'tab-order-plain-and-submenu'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Plain item</Menu.Item>
              <Menu.SubmenuRoot>
                <Menu.SubmenuTrigger delay={0}>More folders</Menu.SubmenuTrigger>
                <Menu.Portal>
                  <Menu.Positioner>
                    <Menu.Popup>
                      <Menu.Item>Archive</Menu.Item>
                    </Menu.Popup>
                  </Menu.Positioner>
                </Menu.Portal>
              </Menu.SubmenuRoot>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'retain-parent-highlight-pointer'}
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
{:else if scenario === 'close-submenu-when-filtered-out'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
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
{:else if scenario === 'keep-submenu-trigger-when-cancel-close'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
              <Menu.Group>
                <Menu.FilterProvider>
                  <Menu.SubmenuRoot
                    open
                    onOpenChange={(nextOpen: boolean, details: MenuRootChangeEventDetails) => {
                      if (!nextOpen) {
                        details.cancel();
                      }
                    }}
                  >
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
              </Menu.Group>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'filter-item-variants'}
  <Menu.FilterProvider defaultValue="banana">
    <Menu.Root open>
      <Menu.Trigger>Fruit</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter fruit" />
            <Menu.List>
              <Menu.Item>Apple</Menu.Item>
              <Menu.CheckboxItem>Banana</Menu.CheckboxItem>
              <Menu.RadioGroup>
                <Menu.RadioItem value="cherry">Cherry</Menu.RadioItem>
              </Menu.RadioGroup>
              <Menu.LinkItem href="#date">Date</Menu.LinkItem>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'preserve-uncontrolled-checkbox'}
  <Menu.FilterProvider>
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter settings" />
            <Menu.List>
              <Menu.CheckboxItem defaultChecked>Show details</Menu.CheckboxItem>
              <Menu.Item>Rename</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{/if}
