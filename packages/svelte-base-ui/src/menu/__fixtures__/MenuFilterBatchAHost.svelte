<script lang="ts">
  import { DirectionProvider } from '../../direction-provider/index.js';
  import { Menu } from '../index.js';
  import type { MenuOrientation } from '../types.js';

  let {
    scenario,
    orientation = 'vertical',
    direction = 'ltr',
    autoFocus = false,
    inputKey = 'first',
    showInput = true,
    controlledOpen,
    onOpenChange,
    onItemClick,
    onDisabledClick,
    value,
    tick = 0,
    itemLabel = 'Rename',
    asyncText = 'Loading',
  }: {
    scenario:
      | 'radio-group-hide'
      | 'kept-mounted-submenu-group'
      | 'popup-focus'
      | 'popup-close-key'
      | 'parts-clear-a11y'
      | 'parts-trigger-missing'
      | 'parts-input-missing'
      | 'parts-clear-missing'
      | 'parts-empty-missing'
      | 'submenu-trigger-focus'
      | 'submenu-trigger-plain-haspopup'
      | 'submenu-trigger-override-haspopup'
      | 'root-trigger-override-haspopup'
      | 'webkit-basic'
      | 'webkit-controlled-hover'
      | 'webkit-checkbox-radio'
      | 'webkit-link-submenu'
      | 'webkit-open-submenu'
      | 'webkit-plain'
      | 'item-keep-focus'
      | 'item-async-text'
      | 'item-array-children'
      | 'item-translate'
      | 'item-dynamic-label'
      | 'item-disabled';
    orientation?: MenuOrientation;
    direction?: 'ltr' | 'rtl';
    autoFocus?: boolean;
    inputKey?: string;
    showInput?: boolean;
    controlledOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    onItemClick?: () => void;
    onDisabledClick?: () => void;
    value?: string;
    tick?: number;
    itemLabel?: string;
    asyncText?: string;
  } = $props();

  let internalOpen = $state(true);
  $effect.pre(() => {
    if (controlledOpen !== undefined) {
      internalOpen = controlledOpen;
    }
  });
  const effectiveOpen = $derived(controlledOpen ?? internalOpen);
  const translations: Record<string, string> = { Rename: 'Zmień nazwę', Delete: 'Usuń' };

  function handleHoverOpenChange(next: boolean) {
    internalOpen = next;
    onOpenChange?.(next);
  }
</script>

{#if scenario === 'radio-group-hide'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
              <Menu.RadioGroup data-testid="sort-group" defaultValue="date">
                <Menu.GroupLabel>Sort by</Menu.GroupLabel>
                <Menu.RadioItem value="date">Date modified</Menu.RadioItem>
                <Menu.RadioItem value="size">Size</Menu.RadioItem>
              </Menu.RadioGroup>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'kept-mounted-submenu-group'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Group data-testid="organize-group">
                <Menu.GroupLabel>Organize</Menu.GroupLabel>
                <Menu.FilterProvider>
                  <Menu.SubmenuRoot>
                    <Menu.SubmenuTrigger>Move to</Menu.SubmenuTrigger>
                    <Menu.Portal keepMounted>
                      <Menu.Positioner>
                        <Menu.Popup>
                          <Menu.Input aria-label="Filter folders" />
                          <Menu.List>
                            <Menu.Group>
                              <Menu.GroupLabel>Folders</Menu.GroupLabel>
                              <Menu.Item>Projects</Menu.Item>
                            </Menu.Group>
                          </Menu.List>
                        </Menu.Popup>
                      </Menu.Positioner>
                    </Menu.Portal>
                  </Menu.SubmenuRoot>
                </Menu.FilterProvider>
              </Menu.Group>
              <Menu.Group>
                <Menu.GroupLabel>Other</Menu.GroupLabel>
                <Menu.Item>Rename</Menu.Item>
              </Menu.Group>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'popup-focus'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Group>
                <Menu.GroupLabel>Edit</Menu.GroupLabel>
                <Menu.Item>Rename</Menu.Item>
              </Menu.Group>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'popup-close-key'}
  <DirectionProvider {direction}>
    <Menu.FilterProvider>
      <Menu.Root defaultOpen {orientation}>
        <Menu.Trigger>Actions</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup>
              <Menu.Input aria-label="Filter actions" />
              <button type="button">Extra action</button>
              <Menu.List>
                <Menu.Item>Rename</Menu.Item>
              </Menu.List>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </Menu.FilterProvider>
  </DirectionProvider>
{:else if scenario === 'parts-clear-a11y'}
  <Menu.FilterProvider defaultValue="query">
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter" />
            <Menu.Clear aria-label="Clear filter" />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'parts-trigger-missing'}
  <Menu.Trigger>Trigger</Menu.Trigger>
{:else if scenario === 'parts-input-missing'}
  <Menu.Input />
{:else if scenario === 'parts-clear-missing'}
  <Menu.Clear />
{:else if scenario === 'parts-empty-missing'}
  <Menu.Empty />
{:else if scenario === 'submenu-trigger-focus'}
  <Menu.FilterProvider>
    <Menu.Root open>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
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
{:else if scenario === 'submenu-trigger-plain-haspopup'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.SubmenuRoot>
                <Menu.SubmenuTrigger>Sort by</Menu.SubmenuTrigger>
                <Menu.Portal>
                  <Menu.Positioner>
                    <Menu.Popup>
                      <Menu.Item>Name</Menu.Item>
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
{:else if scenario === 'submenu-trigger-override-haspopup'}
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
                  <Menu.SubmenuTrigger aria-haspopup="menu">Move to</Menu.SubmenuTrigger>
                  <Menu.Portal>
                    <Menu.Positioner>
                      <Menu.Popup>
                        <Menu.Input aria-label="Filter more" />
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
{:else if scenario === 'root-trigger-override-haspopup'}
  <Menu.FilterProvider>
    <Menu.Root>
      <Menu.Trigger aria-haspopup="menu">Actions</Menu.Trigger>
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
{:else if scenario === 'webkit-basic'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            {#if showInput}
              {#key inputKey}
                <Menu.Input aria-label="Filter actions" autofocus={autoFocus || undefined} />
              {/key}
            {/if}
            <Menu.List>
              <Menu.Item>Apple</Menu.Item>
              <Menu.Item>Banana</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'webkit-controlled-hover'}
  <Menu.FilterProvider autoHighlight="always">
    <Menu.Root
      bind:open={() => effectiveOpen, handleHoverOpenChange}
      onOpenChange={handleHoverOpenChange}
    >
      <Menu.Trigger openOnHover delay={0}>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Apple</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'webkit-checkbox-radio'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.CheckboxItem defaultChecked>Details</Menu.CheckboxItem>
              <Menu.RadioGroup defaultValue="date">
                <Menu.RadioItem value="date">Date</Menu.RadioItem>
              </Menu.RadioGroup>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'webkit-link-submenu'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.LinkItem href="#docs">Documentation</Menu.LinkItem>
              <Menu.FilterProvider>
                <Menu.SubmenuRoot>
                  <Menu.SubmenuTrigger>More actions</Menu.SubmenuTrigger>
                  <Menu.Portal>
                    <Menu.Positioner>
                      <Menu.Popup>
                        <Menu.Input aria-label="Filter more" />
                        <Menu.List>
                          <Menu.Item>Share</Menu.Item>
                        </Menu.List>
                      </Menu.Popup>
                    </Menu.Positioner>
                  </Menu.Portal>
                </Menu.SubmenuRoot>
              </Menu.FilterProvider>
              <Menu.SubmenuRoot>
                <Menu.SubmenuTrigger>Plain submenu</Menu.SubmenuTrigger>
                <Menu.Portal>
                  <Menu.Positioner>
                    <Menu.Popup>
                      <Menu.Item>Copy</Menu.Item>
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
{:else if scenario === 'webkit-open-submenu'}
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
                  <Menu.SubmenuTrigger>More actions</Menu.SubmenuTrigger>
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
{:else if scenario === 'webkit-plain'}
  <Menu.Root defaultOpen>
    <Menu.Trigger>Actions</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Apple</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'item-keep-focus'}
  <Menu.FilterProvider>
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item closeOnClick={false} onclick={onItemClick}>Rename</Menu.Item>
              <Menu.LinkItem href="#details" closeOnClick={false}>Open details</Menu.LinkItem>
              <Menu.CheckboxItem>Show details</Menu.CheckboxItem>
              <Menu.RadioGroup>
                <Menu.RadioItem value="date">Sort by date</Menu.RadioItem>
              </Menu.RadioGroup>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'item-async-text'}
  <Menu.FilterProvider>
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item data-testid="async-item"><span>{asyncText}</span></Menu.Item>
              <Menu.Item>Delete</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'item-array-children'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item><span>Re</span><span>name</span></Menu.Item>
              <Menu.Item>Delete</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'item-translate'}
  <Menu.FilterProvider value={value ?? ''}>
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup data-tick={tick}>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>{translations.Rename}</Menu.Item>
              <Menu.Item>{translations.Delete}</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'item-dynamic-label'}
  <Menu.FilterProvider value={value ?? ''}>
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item label={itemLabel}>{itemLabel}</Menu.Item>
              <Menu.Item>Delete</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'item-disabled'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
              <Menu.Item disabled onclick={onDisabledClick}>Archive</Menu.Item>
              <Menu.Item>Delete</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{/if}
