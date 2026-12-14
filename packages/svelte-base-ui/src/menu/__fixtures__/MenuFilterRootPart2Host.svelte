<script lang="ts">
  import { DirectionProvider } from '../../direction-provider/index.js';
  import { Menu } from '../index.js';
  import type { BaseUIEvent } from '../../types/index.js';
  import type {
    MenuFilterProviderChangeEventDetails,
    MenuFilterProviderOptions,
    MenuOrientation,
    MenuRootChangeEventDetails,
    MenuRootHighlightEventDetails,
  } from '../types.js';
  import MenuFilterLabelChip from './MenuFilterLabelChip.svelte';
  import MenuFilterMountSpy from './MenuFilterMountSpy.svelte';

  type Scenario =
    | 'no-rerender-unaffected'
    | 'kb-nav-menu'
    | 'typeahead-menu'
    | 'component-rendered-text'
    | 'preserve-focus-mousedown'
    | 'rtl-close-aux'
    | 'release-on-clear'
    | 'keep-query-cancel-close'
    | 'empty-no-items'
    | 'empty-group'
    | 'link-modifiers'
    | 'modified-editing-keys'
    | 'modified-cross-axis-submenu'
    | 'open-change-complete'
    | 'trigger-regain-focus'
    | 'trigger-mount-passes'
    | 'input-custom-id'
    | 'label-prop-over-text'
    | 'remove-empty-again'
    | 'non-webkit-aria-selected'
    | 'custom-filter'
    | 'cancel-open'
    | 'cancel-checkbox'
    | 'controlled-checkbox'
    | 'empty-never-mounts'
    | 'ime-composition'
    | 'reason-menu'
    | 'controlled-open-reason'
    | 'no-trigger-rendered'
    | 'label-list-with-trigger'
    | 'list-render-label'
    | 'list-empty-id'
    | 'trigger-empty-id'
    | 'handle-outside-trigger'
    | 'handle-two-triggers'
    | 'consumer-handlers-once'
    | 'consumer-opt-out-key'
    | 'focus-aux-pointer-move'
    | 'focus-return-parent-popup'
    | 'focus-restore-plain-submenu'
    | 'focus-return-unmount-submenu'
    | 'focus-hover-submenu-wait'
    | 'focus-sibling-submenus'
    | 'query-menu'
    | 'shift-tab-cancel'
    | 'keep-mounted'
    | 'with-viewport'
    | 'pointer-leave-default'
    | 'highlight-orientation'
    | 'submenu-highlight'
    | 'regression-submenu-restore'
    | 'regression-hidden-component-labels';

  let {
    scenario,
    onFirstHighlightChange,
    onSecondHighlightChange,
    onClick,
    onLinkClick,
    onOpenChangeComplete,
    onPlainTriggerMount,
    onFilterTriggerMount,
    filter,
    onEmptyMount,
    onValueChange,
    controlledOpen = true,
    onItemHighlighted,
    onTriggerClick,
    onInputKeyDown,
    onPopupKeyDown,
    onPress,
    orientation = 'vertical',
    filterSubmenu = false,
  }: {
    scenario: Scenario;
    onFirstHighlightChange?: () => void;
    onSecondHighlightChange?: () => void;
    onClick?: () => void;
    onLinkClick?: (event: MouseEvent) => void;
    onOpenChangeComplete?: (open: boolean) => void;
    onPlainTriggerMount?: () => void;
    onFilterTriggerMount?: () => void;
    filter?: MenuFilterProviderOptions['filter'];
    onEmptyMount?: () => void;
    onValueChange?: (value: string, details: MenuFilterProviderChangeEventDetails) => void;
    controlledOpen?: boolean;
    onItemHighlighted?: (
      item: HTMLElement | undefined,
      details: MenuRootHighlightEventDetails,
    ) => void;
    onTriggerClick?: () => void;
    onInputKeyDown?: () => void;
    onPopupKeyDown?: () => void;
    onPress?: () => void;
    orientation?: MenuOrientation;
    filterSubmenu?: boolean;
  } = $props();

  let componentQuery = $state('');
  let cancelCloseOpen = $state(true);
  let cancelCloseQuery = $state('');
  let controlledChecked = $state(false);
  const detachedHandle = Menu.createHandle();
  const twoTriggersHandle = Menu.createHandle();

  function trackRenderPass(fn?: () => void) {
    return () => {
      fn?.();
    };
  }
</script>

{#if scenario === 'no-rerender-unaffected'}
  <Menu.FilterProvider>
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item
                class={(state) => {
                  void state.highlighted;
                  onFirstHighlightChange?.();
                  return '';
                }}
              >
                Rename
              </Menu.Item>
              <Menu.Item
                class={(state) => {
                  void state.highlighted;
                  onSecondHighlightChange?.();
                  return '';
                }}
              >
                Delete
              </Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'kb-nav-menu'}
  <Menu.FilterProvider>
    <Menu.Root>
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
{:else if scenario === 'typeahead-menu'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
              <Menu.Item>Duplicate</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'component-rendered-text'}
  <Menu.FilterProvider
    value={componentQuery}
    onValueChange={(nextQuery) => {
      componentQuery = nextQuery;
    }}
  >
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>
                <MenuFilterLabelChip text="Rename" />
              </Menu.Item>
              <Menu.Item>Delete</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'preserve-focus-mousedown'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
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
{:else if scenario === 'rtl-close-aux'}
  <DirectionProvider direction="rtl">
    <Menu.FilterProvider>
      <Menu.Root defaultOpen>
        <Menu.Trigger>Actions</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup>
              <Menu.Input aria-label="Filter actions" />
              <button type="button">Auxiliary action</button>
              <Menu.List>
                <Menu.Item>Rename</Menu.Item>
              </Menu.List>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </Menu.FilterProvider>
  </DirectionProvider>
{:else if scenario === 'release-on-clear'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.Clear aria-label="Clear filter" />
            <Menu.List>
              <Menu.Item onclick={onClick}>Apple</Menu.Item>
              <Menu.Item>Banana</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'keep-query-cancel-close'}
  <button type="button" onclick={() => (cancelCloseOpen = !cancelCloseOpen)}>toggle</button>
  <Menu.FilterProvider
    value={cancelCloseQuery}
    onValueChange={(value, details) => {
      if (details.reason === 'popup-close') {
        details.cancel();
        return;
      }
      cancelCloseQuery = value;
    }}
  >
    <Menu.Root bind:open={cancelCloseOpen} modal={false}>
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
{:else if scenario === 'empty-no-items'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.Empty>No actions found</Menu.Empty>
            <Menu.List />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'empty-group'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Group>
                <Menu.GroupLabel>Empty section</Menu.GroupLabel>
              </Menu.Group>
              <Menu.Item>Rename</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'link-modifiers'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.LinkItem href="#docs" onclick={onLinkClick}>Docs</Menu.LinkItem>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'modified-editing-keys'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
              <Menu.Item>Duplicate</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'modified-cross-axis-submenu'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.SubmenuRoot>
                <Menu.SubmenuTrigger delay={0}>Share</Menu.SubmenuTrigger>
                <Menu.Portal>
                  <Menu.Positioner>
                    <Menu.Popup data-testid="submenu-list">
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
{:else if scenario === 'open-change-complete'}
  <Menu.FilterProvider>
    <Menu.Root {onOpenChangeComplete}>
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
{:else if scenario === 'trigger-regain-focus'}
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
{:else if scenario === 'trigger-mount-passes'}
  <Menu.Root>
    <Menu.Trigger>
      {#snippet render(props)}
        <button {...props} {@attach trackRenderPass(onPlainTriggerMount)}>Plain</button>
      {/snippet}
    </Menu.Trigger>
  </Menu.Root>
  <Menu.FilterProvider>
    <Menu.Root>
      <Menu.Trigger>
        {#snippet render(props)}
          <button {...props} {@attach trackRenderPass(onFilterTriggerMount)}>Filterable</button>
        {/snippet}
      </Menu.Trigger>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'input-custom-id'}
  <Menu.FilterProvider>
    <Menu.Root open>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <label for="action-filter">Filter actions</label>
            <Menu.Input id="action-filter" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'label-prop-over-text'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item label="Apple">Fruit one</Menu.Item>
              <Menu.Item>Banana</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'remove-empty-again'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.Empty>No actions found</Menu.Empty>
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'non-webkit-aria-selected'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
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
{:else if scenario === 'custom-filter'}
  <Menu.FilterProvider {filter}>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>Delete</Menu.Item>
              <Menu.Item>Rename</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'cancel-open'}
  <Menu.FilterProvider>
    <Menu.Root onOpenChange={(_, eventDetails) => eventDetails.cancel()}>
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
{:else if scenario === 'cancel-checkbox'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.CheckboxItem
                closeOnClick={false}
                onCheckedChange={(_, eventDetails) => eventDetails.cancel()}
              >
                Show hidden
              </Menu.CheckboxItem>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'controlled-checkbox'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.CheckboxItem closeOnClick={false} bind:checked={controlledChecked}>
                Show hidden
              </Menu.CheckboxItem>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'empty-never-mounts'}
  <Menu.FilterProvider>
    <Menu.Root>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.Empty>
              <MenuFilterMountSpy onMount={onEmptyMount} text="No results" />
            </Menu.Empty>
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
              <Menu.Item>Delete</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'ime-composition'}
  <Menu.FilterProvider {onValueChange}>
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.Empty>No actions found.</Menu.Empty>
            <Menu.List>
              <Menu.Item>日本語</Menu.Item>
              <Menu.Item>Rename</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'reason-menu'}
  <Menu.FilterProvider {onValueChange}>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.Clear aria-label="Clear filter" />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'controlled-open-reason'}
  <Menu.FilterProvider defaultValue="ren" {onValueChange}>
    <Menu.Root open={controlledOpen}>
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
{:else if scenario === 'no-trigger-rendered'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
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
{:else if scenario === 'label-list-with-trigger'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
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
{:else if scenario === 'list-render-label'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              {#snippet render(props)}
                <div {...props} aria-label="Commands">
                  <Menu.Item>Rename</Menu.Item>
                </div>
              {/snippet}
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'list-empty-id'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              {#snippet render(props)}
                <div {...props} id="">
                  <Menu.Item>Rename</Menu.Item>
                </div>
              {/snippet}
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'trigger-empty-id'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>
        {#snippet render(props)}
          <button {...props} id="">Actions</button>
        {/snippet}
      </Menu.Trigger>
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
{:else if scenario === 'handle-outside-trigger'}
  <Menu.FilterProvider>
    <Menu.Root handle={detachedHandle}>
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
  <Menu.Trigger handle={detachedHandle}>Actions</Menu.Trigger>
{:else if scenario === 'handle-two-triggers'}
  <Menu.Trigger handle={twoTriggersHandle}>First trigger</Menu.Trigger>
  <Menu.Trigger handle={twoTriggersHandle}>Second trigger</Menu.Trigger>
  <Menu.FilterProvider>
    <Menu.Root handle={twoTriggersHandle} {onItemHighlighted}>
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
{:else if scenario === 'consumer-handlers-once'}
  <Menu.FilterProvider>
    <Menu.Root>
      <Menu.Trigger onclick={onTriggerClick}>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup onkeydown={onPopupKeyDown}>
            <Menu.Input aria-label="Filter actions" onkeydown={onInputKeyDown} />
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'consumer-opt-out-key'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input
              aria-label="Filter actions"
              onkeydown={(event: BaseUIEvent<KeyboardEvent>) => {
                if (event.key === 'ArrowUp' || event.key === 'Enter') {
                  event.preventBaseUIHandler();
                }
              }}
            />
            <Menu.List>
              <Menu.Item onclick={onPress}>Rename</Menu.Item>
              <Menu.Item>Delete</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'focus-aux-pointer-move'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup data-testid="popup">
            <Menu.Input aria-label="Filter actions" />
            <button type="button">Auxiliary action</button>
            <Menu.List>
              <Menu.Item>Rename</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'focus-return-parent-popup'}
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
{:else if scenario === 'focus-restore-plain-submenu'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.SubmenuRoot>
                <Menu.SubmenuTrigger delay={0}>Share</Menu.SubmenuTrigger>
                <Menu.Portal>
                  <Menu.Positioner>
                    <Menu.Popup>
                      <Menu.List>
                        <Menu.Item>Email</Menu.Item>
                      </Menu.List>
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
{:else if scenario === 'focus-return-unmount-submenu'}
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
                  <Menu.SubmenuTrigger delay={0} closeDelay={0}>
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
{:else if scenario === 'focus-hover-submenu-wait'}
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
                      <Menu.Popup data-testid="submenu-popup">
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
{:else if scenario === 'focus-sibling-submenus'}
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
                  <Menu.SubmenuTrigger delay={0} closeDelay={10}>Move to folder</Menu.SubmenuTrigger>
                  <Menu.Portal>
                    <Menu.Positioner>
                      <Menu.Popup>
                        <Menu.Input aria-label="Filter Move to folder" />
                        <Menu.List>
                          <Menu.Item>Option</Menu.Item>
                        </Menu.List>
                      </Menu.Popup>
                    </Menu.Positioner>
                  </Menu.Portal>
                </Menu.SubmenuRoot>
              </Menu.FilterProvider>
              <Menu.FilterProvider>
                <Menu.SubmenuRoot>
                  <Menu.SubmenuTrigger delay={50} closeDelay={10}>Share</Menu.SubmenuTrigger>
                  <Menu.Portal>
                    <Menu.Positioner>
                      <Menu.Popup>
                        <Menu.Input aria-label="Filter Share" />
                        <Menu.List>
                          <Menu.Item>Option</Menu.Item>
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
{:else if scenario === 'query-menu'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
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
{:else if scenario === 'shift-tab-cancel'}
  <Menu.FilterProvider>
    <Menu.Root
      defaultOpen
      onOpenChange={(nextOpen: boolean, details: MenuRootChangeEventDetails) => {
        if (!nextOpen) {
          details.cancel();
        }
      }}
    >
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
{:else if scenario === 'keep-mounted'}
  <Menu.FilterProvider>
    <Menu.Root>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal keepMounted>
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
{:else if scenario === 'with-viewport'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.Viewport>
              <Menu.List>
                <Menu.Item>Rename</Menu.Item>
                <Menu.Item>Delete</Menu.Item>
              </Menu.List>
            </Menu.Viewport>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'pointer-leave-default'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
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
{:else if scenario === 'highlight-orientation'}
  <Menu.FilterProvider>
    <Menu.Root open {orientation} {onItemHighlighted}>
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
{:else if scenario === 'submenu-highlight'}
  <Menu.FilterProvider>
    <Menu.Root open {onItemHighlighted}>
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
{:else if scenario === 'regression-submenu-restore'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              {#if filterSubmenu}
                <Menu.FilterProvider>
                  <Menu.SubmenuRoot>
                    <Menu.SubmenuTrigger openOnHover={false}>More</Menu.SubmenuTrigger>
                    <Menu.Portal>
                      <Menu.Positioner>
                        <Menu.Popup>
                          <Menu.Input aria-label="Filter child actions" />
                          <Menu.List>
                            <Menu.Item>Child action</Menu.Item>
                          </Menu.List>
                        </Menu.Popup>
                      </Menu.Positioner>
                    </Menu.Portal>
                  </Menu.SubmenuRoot>
                </Menu.FilterProvider>
              {:else}
                <Menu.SubmenuRoot>
                  <Menu.SubmenuTrigger openOnHover={false}>More</Menu.SubmenuTrigger>
                  <Menu.Portal>
                    <Menu.Positioner>
                      <Menu.Popup>
                        <Menu.Item>Child action</Menu.Item>
                      </Menu.Popup>
                    </Menu.Positioner>
                  </Menu.Portal>
                </Menu.SubmenuRoot>
              {/if}
              <Menu.Item>Rename</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'regression-hidden-component-labels'}
  <Menu.FilterProvider {filter} autoHighlight="always" defaultValue="Match">
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              {#each Array.from({ length: 20 }, (_, index) => index) as index (index)}
                <Menu.Item>
                  <MenuFilterLabelChip
                    text={index < 2 ? `Match ${index}` : `Hidden ${index}`}
                  />
                </Menu.Item>
              {/each}
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{/if}
