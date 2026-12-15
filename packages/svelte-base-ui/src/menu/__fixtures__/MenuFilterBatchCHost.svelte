<script lang="ts">
  import { createMenuHandle, Menu } from '../index.js';
  import type {
    MenuFilterProviderChangeEventDetails,
    MenuRootHighlightEventDetails,
  } from '../types.js';

  let {
    scenario,
    openOnHover = false,
    onInputFocus,
    controlledOpen,
    filterValue,
    defaultValue = '',
    onValueChange,
    autoHighlight = false,
    onItemClick,
    onItemHighlighted,
    onTriggerKeyDown,
    inserted = false,
    appended = false,
    modal,
    withSubmenu = false,
    filteredParent = false,
    submenuOpenOnHover = true,
    parentFilterable = false,
    submenuFilterable = false,
    firstSubmenu = false,
    shadowContainer,
  }: {
    scenario: string;
    openOnHover?: boolean;
    onInputFocus?: () => void;
    controlledOpen?: boolean | undefined;
    filterValue?: string | undefined;
    defaultValue?: string;
    onValueChange?: (value: string, details: MenuFilterProviderChangeEventDetails) => void;
    autoHighlight?: boolean | 'always';
    onItemClick?: () => void;
    onItemHighlighted?: (
      item: HTMLElement | undefined,
      details: MenuRootHighlightEventDetails,
    ) => void;
    onTriggerKeyDown?: (event: any) => void;
    inserted?: boolean;
    appended?: boolean;
    modal?: boolean;
    withSubmenu?: boolean;
    filteredParent?: boolean;
    submenuOpenOnHover?: boolean;
    parentFilterable?: boolean;
    submenuFilterable?: boolean;
    firstSubmenu?: boolean;
    shadowContainer?: HTMLElement | ShadowRoot | null;
  } = $props();

  const handle = createMenuHandle();
  let internalOpen = $state(false);
  const resolvedOpen = $derived(controlledOpen ?? internalOpen);
  function handleControlledOpen(next: boolean) {
    internalOpen = next;
  }

  let subInputValue = $state('pro');
</script>

{#if scenario === 'initial-highlight'}
  <Menu.FilterProvider>
    <Menu.Root>
      <Menu.Trigger {openOnHover} delay={0}>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" onfocus={onInputFocus} />
            <Menu.Empty>No actions found.</Menu.Empty>
            <Menu.List>
              <Menu.Item disabled>Unavailable</Menu.Item>
              <Menu.Item>Rename</Menu.Item>
              <Menu.Item>Delete</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'initial-highlight-submenu-sr'}
  <Menu.Root defaultOpen>
    <Menu.Trigger>Actions</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.FilterProvider>
            <Menu.SubmenuRoot>
              <Menu.SubmenuTrigger openOnHover={false}>Move to</Menu.SubmenuTrigger>
              <Menu.Portal>
                <Menu.Positioner>
                  <Menu.Popup>
                    <Menu.Input aria-label="Filter destinations" />
                    <Menu.List>
                      <Menu.Item>Documents</Menu.Item>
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
{:else if scenario === 'initial-highlight-controlled'}
  <Menu.FilterProvider>
    <Menu.Root
      bind:open={() => resolvedOpen, handleControlledOpen}
      onOpenChange={handleControlledOpen}
    >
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
{:else if scenario === 'scoping-basic'}
  <Menu.FilterProvider
    bind:value={() => filterValue, () => {}}
    {defaultValue}
    {onValueChange}
    {autoHighlight}
  >
    <Menu.Root open>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item onclick={onItemClick}>Rename</Menu.Item>
              <Menu.Item>Delete</Menu.Item>
              <Menu.Item>Duplicate</Menu.Item>
            </Menu.List>
            <Menu.Empty>No results</Menu.Empty>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'scoping-plain'}
  <Menu.Root open>
    <Menu.Trigger>Actions</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Delete</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'scoping-throw-plain'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Input />
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'scoping-throw-plain-submenu'}
  <Menu.FilterProvider>
    <Menu.Root open>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.SubmenuRoot defaultOpen>
                <Menu.SubmenuTrigger>Move to</Menu.SubmenuTrigger>
                <Menu.Portal>
                  <Menu.Positioner>
                    <Menu.Popup>
                      <Menu.Input aria-label="Filter folders" />
                      <Menu.Item>Projects</Menu.Item>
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
{:else if scenario === 'scoping-plain-submenu'}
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
              <Menu.Item>Duplicate</Menu.Item>
              <Menu.SubmenuRoot>
                <Menu.SubmenuTrigger>Move to</Menu.SubmenuTrigger>
                <Menu.Portal>
                  <Menu.Positioner>
                    <Menu.Popup>
                      <Menu.Item>Projects</Menu.Item>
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
{:else if scenario === 'scoping-filter-submenu'}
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
              <Menu.Item>Duplicate</Menu.Item>
              <Menu.FilterProvider>
                <Menu.SubmenuRoot>
                  <Menu.SubmenuTrigger>Move to</Menu.SubmenuTrigger>
                  <Menu.Portal>
                    <Menu.Positioner>
                      <Menu.Popup>
                        <Menu.Input aria-label="Filter folders" />
                        <Menu.List>
                          <Menu.Item>Projects</Menu.Item>
                          <Menu.Item>Archive</Menu.Item>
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
{:else if scenario === 'scoping-filter-submenu-of-plain'}
  <Menu.Root open>
    <Menu.Trigger>Actions</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Rename</Menu.Item>
          <Menu.FilterProvider>
            <Menu.SubmenuRoot open>
              <Menu.SubmenuTrigger>Move to</Menu.SubmenuTrigger>
              <Menu.Portal>
                <Menu.Positioner>
                  <Menu.Popup>
                    <Menu.Input aria-label="Filter folders" />
                    <Menu.List>
                      <Menu.Item>Projects</Menu.Item>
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
{:else if scenario === 'scoping-detached'}
  <Menu.Trigger {handle}>Actions</Menu.Trigger>
  <Menu.FilterProvider>
    <Menu.Root {handle}>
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
{:else if scenario === 'scoping-enter-leave-plain-submenu'}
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
                <Menu.SubmenuTrigger>Share</Menu.SubmenuTrigger>
                <Menu.Portal>
                  <Menu.Positioner>
                    <Menu.Popup data-testid="submenu">
                      <Menu.Item>Email</Menu.Item>
                      <Menu.Item>Copy link</Menu.Item>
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
{:else if scenario === 'scoping-plain-submenu-exiting'}
  <style>
    .exiting {
      transition: opacity 300ms;
    }
    .exiting[data-ending-style] {
      opacity: 0;
    }
  </style>
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup class="exiting">
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
              <Menu.SubmenuRoot>
                <Menu.SubmenuTrigger>Share</Menu.SubmenuTrigger>
                <Menu.Portal>
                  <Menu.Positioner>
                    <Menu.Popup class="exiting" data-testid="submenu">
                      <Menu.Item>Email</Menu.Item>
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
{:else if scenario === 'scoping-hover-relay'}
  <Menu.FilterProvider>
    <Menu.Root>
      <Menu.Trigger openOnHover delay={0} onkeydown={onTriggerKeyDown}>Actions</Menu.Trigger>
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
{:else if scenario === 'scoping-warn-no-input'}
  <Menu.FilterProvider>
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'scoping-no-warn-detached'}
  <Menu.FilterProvider>
    <Menu.Root {handle} open>
      <Menu.Trigger {handle}>Actions</Menu.Trigger>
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
{:else if scenario === 'scoping-highlight-cb'}
  <Menu.FilterProvider {autoHighlight}>
    <Menu.Root open {onItemHighlighted}>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
              <Menu.Item label="Remove">Delete</Menu.Item>
              <Menu.Item>Duplicate</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'scoping-insert'}
  <Menu.FilterProvider>
    <Menu.Root open {onItemHighlighted}>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              {#if inserted}
                <Menu.Item>Archive</Menu.Item>
              {/if}
              <Menu.Item>Rename</Menu.Item>
              <Menu.Item>Delete</Menu.Item>
              <Menu.Item>Duplicate</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'scoping-append'}
  <Menu.FilterProvider>
    <Menu.Root open {onItemHighlighted}>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter reports" />
            <Menu.List>
              <Menu.Item>Report A</Menu.Item>
              <Menu.Item>Report B</Menu.Item>
              <Menu.Item>Other</Menu.Item>
              {#if appended}
                <Menu.Item>Zebra</Menu.Item>
              {/if}
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'scoping-reopen-append'}
  <Menu.FilterProvider>
    <Menu.Root>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Save</Menu.Item>
              <Menu.Item>Save as</Menu.Item>
              <Menu.Item>Delete</Menu.Item>
              {#if appended}
                <Menu.Item>Recent</Menu.Item>
              {/if}
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'scoping-independent-menu'}
  <Menu.FilterProvider>
    <Menu.Root bind:open={() => true, () => {}}>
      <Menu.Trigger>Parent</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter parent" />
            <Menu.List>
              <Menu.Item>Parent action</Menu.Item>
            </Menu.List>
            <Menu.Root defaultOpen>
              <Menu.Trigger>Independent</Menu.Trigger>
              <Menu.Portal>
                <Menu.Positioner>
                  <Menu.Popup>
                    <Menu.Item>Independent action</Menu.Item>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.Root>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'scoping-focus-menu'}
  <div>
    <Menu.FilterProvider {defaultValue}>
      <Menu.Root defaultOpen {modal}>
        <Menu.Trigger>Actions</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup data-testid="popup">
              <Menu.Input aria-label="Filter actions" />
              {#if defaultValue}
                <Menu.Clear aria-label="Clear query" />
              {/if}
              <Menu.List>
                <Menu.Item>Rename</Menu.Item>
                {#if withSubmenu}
                  <Menu.FilterProvider>
                    <Menu.SubmenuRoot>
                      <Menu.SubmenuTrigger>More</Menu.SubmenuTrigger>
                      <Menu.Portal>
                        <Menu.Positioner>
                          <Menu.Popup data-testid="submenu-popup">
                            <Menu.Input aria-label="Filter more" />
                            <Menu.List>
                              <Menu.Item>Share</Menu.Item>
                            </Menu.List>
                          </Menu.Popup>
                        </Menu.Positioner>
                      </Menu.Portal>
                    </Menu.SubmenuRoot>
                  </Menu.FilterProvider>
                {/if}
              </Menu.List>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </Menu.FilterProvider>
    <input data-testid="after" />
  </div>
{:else if scenario === 'scoping-open-method'}
  <div>
    <Menu.FilterProvider>
      <Menu.Root>
        <Menu.Trigger {openOnHover} delay={0}>Actions</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup data-testid="popup">
              <Menu.Input aria-label="Filter actions" />
              <Menu.List>
                <Menu.Item>Rename</Menu.Item>
              </Menu.List>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </Menu.FilterProvider>
    <input data-testid="after" />
  </div>
{:else if scenario === 'pointer-focus'}
  {#if filteredParent}
    <Menu.FilterProvider>
      <Menu.Root defaultOpen modal={false}>
        <Menu.Trigger>Actions</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup>
              <Menu.Input aria-label="Filter actions" />
              <Menu.List data-testid="parent-list">
                <Menu.FilterProvider>
                  <Menu.SubmenuRoot>
                    <Menu.SubmenuTrigger openOnHover={submenuOpenOnHover} delay={0}>
                      More
                    </Menu.SubmenuTrigger>
                    <Menu.Portal>
                      <Menu.Positioner>
                        <Menu.Popup>
                          <Menu.Input aria-label="Filter more actions" />
                          <Menu.List>
                            <Menu.Item>Share</Menu.Item>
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
  {:else}
    <Menu.Root defaultOpen modal={false}>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.List data-testid="parent-list">
              <Menu.FilterProvider>
                <Menu.SubmenuRoot>
                  <Menu.SubmenuTrigger openOnHover={submenuOpenOnHover} delay={0}>
                    More
                  </Menu.SubmenuTrigger>
                  <Menu.Portal>
                    <Menu.Positioner>
                      <Menu.Popup>
                        <Menu.Input aria-label="Filter more actions" />
                        <Menu.List>
                          <Menu.Item>Share</Menu.Item>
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
  {/if}
{:else if scenario === 'submenu-controlled-value'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.FilterProvider
                bind:value={subInputValue}
                onValueChange={(nextValue, details) => {
                  onValueChange?.(nextValue, details);
                }}
              >
                <Menu.SubmenuRoot defaultOpen>
                  <Menu.SubmenuTrigger>Move to</Menu.SubmenuTrigger>
                  <Menu.Portal>
                    <Menu.Positioner>
                      <Menu.Popup>
                        <Menu.Input aria-label="Filter folders" />
                        <Menu.List>
                          <Menu.Item>Projects</Menu.Item>
                          <Menu.Item>Archive</Menu.Item>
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
{:else if scenario === 'submenu-cancel-value'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.FilterProvider
                defaultValue="pro"
                onValueChange={(_, eventDetails) => eventDetails.cancel()}
              >
                <Menu.SubmenuRoot defaultOpen>
                  <Menu.SubmenuTrigger>Move to</Menu.SubmenuTrigger>
                  <Menu.Portal>
                    <Menu.Positioner>
                      <Menu.Popup>
                        <Menu.Input aria-label="Filter folders" />
                        <Menu.List>
                          <Menu.Item>Projects</Menu.Item>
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
{:else if scenario === 'submenu-plain-parent'}
  <Menu.Root open>
    <Menu.Trigger>Actions</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Rename</Menu.Item>
          <Menu.FilterProvider {autoHighlight}>
            <Menu.SubmenuRoot>
              <Menu.SubmenuTrigger delay={0} data-testid="submenu-trigger">
                Move to
              </Menu.SubmenuTrigger>
              <Menu.Portal>
                <Menu.Positioner>
                  <Menu.Popup>
                    <Menu.Input aria-label="Filter folders" />
                    <Menu.List data-testid="submenu-list">
                      <Menu.Item>Projects</Menu.Item>
                      <Menu.Item>Archive</Menu.Item>
                    </Menu.List>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.SubmenuRoot>
          </Menu.FilterProvider>
          <Menu.Item>Delete</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'submenu-trigger-scroll'}
  <Menu.Root defaultOpen>
    <Menu.Trigger>Actions</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.FilterProvider>
            <Menu.SubmenuRoot>
              <Menu.SubmenuTrigger openOnHover={false}>More</Menu.SubmenuTrigger>
              <Menu.Portal>
                <Menu.Positioner>
                  <Menu.Popup>
                    <Menu.Input aria-label="Filter child actions" />
                    <Menu.List>
                      <Menu.Item>Child</Menu.Item>
                    </Menu.List>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.SubmenuRoot>
          </Menu.FilterProvider>
          <Menu.Item>Next</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'submenu-ime-close'}
  <Menu.Root defaultOpen>
    <Menu.Trigger>Actions</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.FilterProvider>
            <Menu.SubmenuRoot>
              <Menu.SubmenuTrigger openOnHover={false}>More</Menu.SubmenuTrigger>
              <Menu.Portal>
                <Menu.Positioner>
                  <Menu.Popup>
                    <Menu.Input aria-label="Filter child actions" />
                    <Menu.List>
                      <Menu.Item>Child</Menu.Item>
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
{:else if scenario === 'submenu-horizontal-parent'}
  {#snippet subBlock()}
    {#if submenuFilterable}
      <Menu.FilterProvider>
        <Menu.SubmenuRoot>
          <Menu.SubmenuTrigger>More</Menu.SubmenuTrigger>
          <Menu.Portal container={shadowContainer}>
            <Menu.Positioner>
              <Menu.Popup data-testid="submenu">
                <Menu.Input aria-label="Filter child actions" />
                <Menu.List>
                  <Menu.Item>Child</Menu.Item>
                </Menu.List>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.SubmenuRoot>
      </Menu.FilterProvider>
    {:else}
      <Menu.SubmenuRoot>
        <Menu.SubmenuTrigger>More</Menu.SubmenuTrigger>
        <Menu.Portal container={shadowContainer}>
          <Menu.Positioner>
            <Menu.Popup data-testid="submenu">
              <Menu.List>
                <Menu.Item>Child</Menu.Item>
              </Menu.List>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.SubmenuRoot>
    {/if}
  {/snippet}

  {#if parentFilterable}
    <Menu.FilterProvider>
      <Menu.Root orientation="horizontal">
        <Menu.Trigger>Actions</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup>
              <Menu.Input aria-label="Filter actions" />
              <Menu.List>
                {#if firstSubmenu}
                  {@render subBlock()}
                  <Menu.Item>Middle</Menu.Item>
                  <Menu.Item>Last</Menu.Item>
                {:else}
                  <Menu.Item>First</Menu.Item>
                  {@render subBlock()}
                  <Menu.Item>Last</Menu.Item>
                {/if}
              </Menu.List>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </Menu.FilterProvider>
  {:else}
    <Menu.Root orientation="horizontal">
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.List>
              <Menu.Item>First</Menu.Item>
              {@render subBlock()}
              <Menu.Item>Last</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  {/if}
{/if}
