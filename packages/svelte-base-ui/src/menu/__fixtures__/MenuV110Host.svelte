<script lang="ts">
  import { Menu, createMenuHandle } from '../index.js';
  import { Menubar } from '../../menubar/index.js';
  import { DirectionProvider } from '../../direction-provider/index.js';
  import { Toolbar } from '../../toolbar/index.js';
  import { Toggle } from '../../toggle/index.js';
  import { ToggleGroup } from '../../toggle-group/index.js';
  import type {
    MenuFilterProviderChangeEventDetails,
    MenuRootChangeEventDetails,
  } from '../types.js';

  interface Props {
    scenario:
      | 'filter-arrow-open'
      | 'filter-close-query'
      | 'filter-modality'
      | 'filter-space'
      | 'filter-submenu-caret'
      | 'filter-drag-release'
      | 'item-onclick-focus'
      | 'item-native-press'
      | 'item-drag-checkbox'
      | 'item-drag-disabled'
      | 'menubar-composed-prevent'
      | 'menubar-instant-arrow'
      | 'menubar-controlled-touch'
      | 'popup-data-instant'
      | 'enable-root-sync'
      | 'enable-root-detached'
      | 'toolbar-composite'
      | 'togglegroup-composite'
      | 'reopen-exit-trigger'
      | 'hover-close-action'
      | 'hover-sibling-submenu'
      | 'hover-declined-vs-canceled'
      | 'group-label-render'
      | 'shadow-trigger';
    autoHighlight?: boolean | 'always';
    direction?: 'ltr' | 'rtl';
    nativeButton?: boolean;
    keepSubmenuMounted?: boolean;
    portalInsideToolbar?: boolean;
    cancelHover?: boolean;
    omitLabelId?: boolean;
    shadowContainer?: ShadowRoot | null;
    filterValue?: string;
    controlledOpen?: boolean;
    deferOpenChange?: () => boolean;
    onDeferredOpen?: (open: boolean) => void;
    onValueChange?: (value: string, details: MenuFilterProviderChangeEventDetails) => void;
    onOpenChange?: (open: boolean, details: MenuRootChangeEventDetails) => void;
    onRenameClick?: () => void;
    onDisabledClick?: () => void;
    onParentKeyDown?: (event: KeyboardEvent) => void;
    onMouseUpCheck?: (activeEl: Element | null, currentTarget: Element) => void;
    onClickCheck?: (activeEl: Element | null, currentTarget: Element) => void;
    onEffectDisabledCheck?: (disabled: boolean) => void;
    preventMenubarMouseDown?: () => boolean;
    onTriggerRef?: (el: HTMLElement | null) => void;
    onRenderRef?: (el: HTMLElement | null) => void;
    onRootApi?: (api: { close: () => void; unmount: () => void } | undefined) => void;
    onFirstSubmenuOpen?: (fn: () => void) => void;
    onSetExternalOpen?: (fn: (open: boolean) => void) => void;
    onSetDisabled?: (fn: (disabled: boolean) => void) => void;
  }

  let {
    scenario,
    autoHighlight = false,
    direction = 'ltr',
    nativeButton = false,
    keepSubmenuMounted = false,
    portalInsideToolbar = false,
    cancelHover = false,
    omitLabelId = false,
    shadowContainer = null,
    filterValue = $bindable<string | undefined>(),
    controlledOpen = $bindable<boolean>(false),
    deferOpenChange,
    onDeferredOpen,
    onValueChange,
    onOpenChange,
    onRenameClick,
    onDisabledClick,
    onParentKeyDown,
    onMouseUpCheck,
    onClickCheck,
    onEffectDisabledCheck,
    preventMenubarMouseDown,
    onTriggerRef,
    onRenderRef,
    onRootApi,
    onFirstSubmenuOpen,
    onSetExternalOpen,
    onSetDisabled,
  }: Props = $props();

  let rootApi = $state<{ close: () => void; unmount: () => void } | undefined>(undefined);
  $effect(() => {
    onRootApi?.(rootApi);
  });

  let triggerRef = $state<HTMLElement | null>(null);
  $effect(() => {
    onTriggerRef?.(triggerRef);
  });

  let renderBtnRef = $state<HTMLElement | null>(null);
  $effect(() => {
    onRenderRef?.(renderBtnRef);
  });

  let disabledState = $state(true);
  $effect(() => {
    onSetDisabled?.((next) => {
      disabledState = next;
    });
  });

  // For #6465: inspect trigger.disabled in the same commit effect when disabled flips false
  $effect(() => {
    if (
      (scenario === 'enable-root-sync' || scenario === 'enable-root-detached') &&
      !disabledState &&
      triggerRef
    ) {
      onEffectDisabledCheck?.((triggerRef as HTMLButtonElement).disabled);
      triggerRef.focus();
    }
  });

  const detachedHandle = createMenuHandle();

  let toolbarContainer = $state<HTMLElement | null>(null);

  let firstSubmenuOpen = $state(false);
  $effect(() => {
    onFirstSubmenuOpen?.(() => {
      firstSubmenuOpen = true;
    });
  });

  let externalOpen = $state(false);
  $effect(() => {
    onSetExternalOpen?.((next) => {
      externalOpen = next;
    });
  });

  let editOpen = $state(false);
  let hoverControlledOpen = $state(false);
</script>

{#if scenario === 'filter-arrow-open'}
  <Menu.FilterProvider {autoHighlight}>
    <Menu.Root>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item disabled>Locked</Menu.Item>
              <Menu.Item>Rename</Menu.Item>
              <Menu.Item>Delete</Menu.Item>
              <Menu.Item disabled>Archived</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'filter-close-query'}
  <Menu.FilterProvider
    value={filterValue}
    onValueChange={(val, details) => {
      onValueChange?.(val, details);
      if (filterValue !== undefined) {
        filterValue = val;
      }
    }}
  >
    <Menu.Root bind:open={controlledOpen} {onOpenChange}>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup data-testid="popup">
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
{:else if scenario === 'filter-modality'}
  <Menu.FilterProvider autoHighlight="always">
    <Menu.Root>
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
{:else if scenario === 'filter-space'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item onclick={onRenameClick}>Rename</Menu.Item>
              <Menu.Item>Remove</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'filter-submenu-caret'}
  <DirectionProvider {direction}>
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
  </DirectionProvider>
{:else if scenario === 'filter-drag-release'}
  <Menu.FilterProvider>
    <Menu.Root highlightItemOnHover={false}>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item>One</Menu.Item>
              <Menu.CheckboxItem>Two</Menu.CheckboxItem>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'item-onclick-focus'}
  <Menu.Root>
    <Menu.Trigger>Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup finalFocus={false}>
          <Menu.Item
            onclick={() => {
              (document.querySelector('textarea[aria-label="Editor"]') as HTMLElement)?.focus();
            }}
          >
            Focus editor
          </Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  <textarea aria-label="Editor"></textarea>
{:else if scenario === 'item-native-press'}
  <Menu.Root open highlightItemOnHover={false}>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <input aria-label="Start" />
          {#if nativeButton}
            <Menu.Item
              closeOnClick={false}
              nativeButton={true}
              onmouseup={(event) => {
                onMouseUpCheck?.(
                  event.currentTarget.ownerDocument.activeElement,
                  event.currentTarget,
                );
              }}
              onclick={(event) => {
                onClickCheck?.(
                  event.currentTarget.ownerDocument.activeElement,
                  event.currentTarget,
                );
              }}
            >
              {#snippet render(props)}
                <button {...props} type="button">Item</button>
              {/snippet}
            </Menu.Item>
          {:else}
            <Menu.Item
              closeOnClick={false}
              nativeButton={false}
              onmouseup={(event) => {
                onMouseUpCheck?.(
                  event.currentTarget.ownerDocument.activeElement,
                  event.currentTarget,
                );
              }}
              onclick={(event) => {
                onClickCheck?.(
                  event.currentTarget.ownerDocument.activeElement,
                  event.currentTarget,
                );
              }}
            >
              Item
            </Menu.Item>
          {/if}
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'item-drag-checkbox'}
  <Menu.Root>
    <Menu.Trigger>Toggle</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>One</Menu.Item>
          <Menu.CheckboxItem>Two</Menu.CheckboxItem>
          <Menu.Item>Three</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'item-drag-disabled'}
  <Menu.Root highlightItemOnHover={false}>
    <Menu.Trigger>Toggle</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>One</Menu.Item>
          <Menu.Item disabled onclick={onDisabledClick}>Two</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'menubar-composed-prevent'}
  <Menubar>
    <Menu.Root {onOpenChange}>
      <Menu.Trigger
        bind:ref={triggerRef}
        onmousedown={(event) => {
          if (preventMenubarMouseDown?.()) {
            event.preventBaseUIHandler();
          }
        }}
      >
        {#snippet render(props)}
          <button {...props} bind:this={renderBtnRef} type="button">File</button>
        {/snippet}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Item>New</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menubar>
{:else if scenario === 'menubar-instant-arrow'}
  <Menubar>
    <Menu.Root>
      <Menu.Trigger data-testid="file-trigger">File</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup data-testid="file-menu">
            <Menu.Item>New</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menubar>
{:else if scenario === 'menubar-controlled-touch'}
  <Menubar>
    <Menu.Root>
      <Menu.Trigger data-testid="file-trigger">File</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup data-testid="file-menu">
            <Menu.Item>New</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
    <Menu.Root
      open={editOpen}
      onOpenChange={(nextOpen, details) => {
        onOpenChange?.(nextOpen, details);
        editOpen = nextOpen;
      }}
    >
      <Menu.Trigger data-testid="edit-trigger">Edit</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup data-testid="edit-menu">
            <Menu.Item>Cut</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menubar>
{:else if scenario === 'popup-data-instant'}
  <Menu.Root>
    <Menu.Trigger>Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup data-testid="popup">
          <Menu.Item>Item</Menu.Item>
          <Menu.SubmenuRoot>
            <Menu.SubmenuTrigger data-testid="submenu-trigger">More</Menu.SubmenuTrigger>
            <Menu.Portal keepMounted={keepSubmenuMounted}>
              <Menu.Positioner>
                <Menu.Popup data-testid="submenu-popup">
                  <Menu.Item>Sub item</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'enable-root-sync'}
  <button type="button" onclick={() => (disabledState = false)}>enable</button>
  <Menu.Root disabled={disabledState}>
    <Menu.Trigger bind:ref={triggerRef}>Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Item</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'enable-root-detached'}
  <button type="button" onclick={() => (disabledState = false)}>enable</button>
  <Menu.Trigger handle={detachedHandle} bind:ref={triggerRef}>Open</Menu.Trigger>
  <Menu.Root handle={detachedHandle} disabled={disabledState}>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Item</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'toolbar-composite'}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div onkeydown={onParentKeyDown}>
    <Toolbar.Root>
      <Toolbar.Button>First</Toolbar.Button>
      <Menu.Root modal={false}>
        <Toolbar.Button>
          {#snippet render(toolbarProps)}
            <Menu.Trigger {...toolbarProps}>Open</Menu.Trigger>
          {/snippet}
        </Toolbar.Button>
        <Menu.Portal container={portalInsideToolbar ? toolbarContainer : undefined}>
          <Menu.Positioner>
            <Menu.Popup>
              <Menu.Item>Item</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <Toolbar.Button>Last</Toolbar.Button>
      <div bind:this={toolbarContainer}></div>
    </Toolbar.Root>
  </div>
{:else if scenario === 'togglegroup-composite'}
  <ToggleGroup>
    <Toggle value="first">First</Toggle>
    <Menu.Root modal={false}>
      <Toggle value="open">
        {#snippet render(toggleProps)}
          <Menu.Trigger {...toggleProps} nativeButton>Open</Menu.Trigger>
        {/snippet}
      </Toggle>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Item>Item</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
    <Toggle value="last">Last</Toggle>
  </ToggleGroup>
{:else if scenario === 'reopen-exit-trigger'}
  <Menu.Root
    open={externalOpen}
    onOpenChange={(nextOpen) => {
      if (deferOpenChange?.()) {
        onDeferredOpen?.(nextOpen);
      } else {
        externalOpen = nextOpen;
      }
    }}
  >
    <Menu.Trigger>Trigger 1</Menu.Trigger>
    <Menu.Trigger>Trigger 2</Menu.Trigger>
    <Menu.Portal keepMounted>
      <Menu.Positioner>
        <Menu.Popup data-testid="popup">
          <Menu.Item>Item</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'hover-close-action'}
  <Menu.Root bind:this={rootApi} {onOpenChange}>
    <Menu.Trigger openOnHover delay={100}>Toggle</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Item</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'hover-sibling-submenu'}
  <Menu.Root defaultOpen>
    <Menu.Trigger>Toggle</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.SubmenuRoot bind:open={firstSubmenuOpen}>
            <Menu.SubmenuTrigger>First</Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup data-testid="first-popup">
                  <Menu.Item>First item</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
          <Menu.SubmenuRoot {onOpenChange}>
            <Menu.SubmenuTrigger delay={100}>Second</Menu.SubmenuTrigger>
            <Menu.Portal keepMounted>
              <Menu.Positioner>
                <Menu.Popup data-testid="second-popup">
                  <Menu.Item>Second item</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'hover-declined-vs-canceled'}
  <Menu.Root
    open={hoverControlledOpen}
    onOpenChange={(nextOpen, details) => {
      onOpenChange?.(nextOpen, details);
      if (details.reason === 'trigger-hover') {
        if (cancelHover) {
          details.cancel();
        }
      } else {
        hoverControlledOpen = nextOpen;
      }
    }}
  >
    <Menu.Trigger openOnHover delay={0}>Toggle</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Item</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'group-label-render'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Group>
            {#if omitLabelId}
              <Menu.GroupLabel>
                {#snippet render(props)}
                  <div {...props} id={undefined}>Label</div>
                {/snippet}
              </Menu.GroupLabel>
            {:else}
              <Menu.GroupLabel>
                {#snippet render(props)}
                  <div {...props} id="custom">Label</div>
                {/snippet}
              </Menu.GroupLabel>
            {/if}
            <Menu.Item>Item</Menu.Item>
          </Menu.Group>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'shadow-trigger'}
  <Menu.Root>
    <Menu.Trigger delay={0} openOnHover>Open</Menu.Trigger>
    <Menu.Portal container={shadowContainer}>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Item</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{/if}
