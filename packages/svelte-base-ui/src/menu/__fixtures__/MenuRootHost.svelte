<script lang="ts">
  import { DirectionProvider } from '../../direction-provider/index.js';
  import { Dialog } from '../../dialog/index.js';
  import { AlertDialog } from '../../alert-dialog/index.js';
  import { Popover } from '../../popover/index.js';
  import { REASONS } from '../../internals/reasons.js';
  import { Menu, createMenuHandle } from '../index.js';
  import MicrotaskItems from './MicrotaskItems.svelte';
  import type { Orientation } from '../../types/index.js';
  import type { MenuRootChangeEventDetails, MenuRootHighlightEventDetails } from '../types.js';

  let {
    scenario = 'standard',
    mode = 'contained',
    open = $bindable<boolean | undefined>(),
    defaultOpen = false,
    modal,
    disabled = false,
    orientation = 'vertical',
    loopFocus = true,
    highlightItemOnHover = true,
    closeParentOnEsc = false,
    keepMounted = false,
    openOnHover = false,
    delay = 100,
    closeDelay = 0,
    submenuOpenOnHover = true,
    submenuDelay = 100,
    submenuCloseDelay = 0,
    submenuKeepMounted = false,
    direction = 'ltr',
    popupClass,
    positionerStyle,
    customTriggerId,
    inserted = false,
    onOpenChange,
    onOpenChangeComplete,
    onItemHighlighted,
    onSubmenuOpenChange,
    onItemClick,
    onMenuRef,
  }: {
    scenario?: string;
    mode?: 'contained' | 'detached';
    open?: boolean | undefined;
    defaultOpen?: boolean;
    modal?: boolean | undefined;
    disabled?: boolean;
    orientation?: Orientation;
    loopFocus?: boolean;
    highlightItemOnHover?: boolean;
    closeParentOnEsc?: boolean;
    keepMounted?: boolean;
    openOnHover?: boolean;
    delay?: number;
    closeDelay?: number;
    submenuOpenOnHover?: boolean;
    submenuDelay?: number;
    submenuCloseDelay?: number;
    submenuKeepMounted?: boolean;
    direction?: 'ltr' | 'rtl';
    popupClass?: string | undefined;
    positionerStyle?: string | undefined;
    customTriggerId?: string | undefined;
    inserted?: boolean;
    onOpenChange?: (open: boolean, details: MenuRootChangeEventDetails) => void;
    onOpenChangeComplete?: (open: boolean) => void;
    onItemHighlighted?: (
      item: HTMLElement | undefined,
      details: MenuRootHighlightEventDetails,
    ) => void;
    onSubmenuOpenChange?: (open: boolean, details: MenuRootChangeEventDetails) => void;
    onItemClick?: (event: MouseEvent) => void;
    onMenuRef?: (actions: { close: () => void; unmount: () => void }) => void;
  } = $props();

  const handle = createMenuHandle();
  let internalOpen = $state(false);
  let itemsFiltered = $state(false);
  let menuInstance = $state<{ close: () => void; unmount: () => void } | undefined>(undefined);
  let dialogOpen = $state(false);

  $effect(() => {
    if (menuInstance && onMenuRef) {
      onMenuRef(menuInstance);
    }
  });
</script>

{#if scenario === 'ignore-shift-tab-close'}
  <Menu.Root
    modal={false}
    bind:open={
      () => internalOpen,
      (nextOpen) => {
        internalOpen = nextOpen;
      }
    }
    onOpenChange={(nextOpen, details) => {
      if (details.reason === REASONS.focusOut) {
        details.cancel();
        return;
      }
      internalOpen = nextOpen;
    }}
  >
    <Menu.Trigger>Toggle</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Item</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'cancel-shift-tab'}
  <Menu.Root
    defaultOpen
    onOpenChange={(nextOpen, details) => {
      if (!nextOpen) {
        details.cancel();
      }
    }}
  >
    <Menu.Trigger>Toggle</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Item</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'hover-gap'}
  <Menu.Root modal={false}>
    <Menu.Trigger data-testid="trigger" openOnHover delay={0}>Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner sideOffset={24}>
        <Menu.Popup data-testid="popup">
          <Menu.Item data-testid="item">One</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'microtask-items'}
  <Menu.Root>
    <Menu.Trigger data-testid="trigger">Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <MicrotaskItems>
            <Menu.Item>One</Menu.Item>
            <Menu.Item>Two</Menu.Item>
          </MicrotaskItems>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'screen-reader-open'}
  <Menu.Root>
    <Menu.Trigger data-testid="trigger">Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>One</Menu.Item>
          <Menu.Item>Two</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'nested-modal-warn'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.SubmenuRoot defaultOpen {...{ modal: false } as any}>
            <Menu.SubmenuTrigger>More</Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup />
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'standard'}
  <DirectionProvider {direction}>
    <div>
      <input type="text" data-testid="before" />
      <Menu.Root
        bind:this={menuInstance}
        bind:open
        {defaultOpen}
        {modal}
        {disabled}
        {orientation}
        {loopFocus}
        {highlightItemOnHover}
        {onOpenChange}
        {onOpenChangeComplete}
        {onItemHighlighted}
        handle={mode === 'detached' ? handle : undefined}
      >
        {#if mode === 'contained'}
          {#if customTriggerId}
            <Menu.Trigger {openOnHover} {delay} {closeDelay}>
              {#snippet render(props)}
                <button {...props} id={customTriggerId}>Toggle</button>
              {/snippet}
            </Menu.Trigger>
          {:else}
            <Menu.Trigger {openOnHover} {delay} {closeDelay}>Toggle</Menu.Trigger>
          {/if}
        {/if}
        <Menu.Portal {keepMounted}>
          <Menu.Positioner data-testid="menu-positioner" style={positionerStyle}>
            <Menu.Popup data-testid="menu" class={popupClass}>
              <Menu.Item data-testid="item-1" onclick={onItemClick}>Item 1</Menu.Item>
              <Menu.Item data-testid="item-2">Item 2</Menu.Item>
              <Menu.Item data-testid="item-3" disabled>Item 3</Menu.Item>
              <Menu.SubmenuRoot {orientation} {closeParentOnEsc} onOpenChange={onSubmenuOpenChange}>
                <Menu.SubmenuTrigger
                  data-testid="submenu-trigger"
                  openOnHover={submenuOpenOnHover}
                  delay={submenuDelay}
                  closeDelay={submenuCloseDelay}
                >
                  Item 4
                </Menu.SubmenuTrigger>
                <Menu.Portal keepMounted={submenuKeepMounted}>
                  <Menu.Positioner data-testid="submenu-positioner">
                    <Menu.Popup data-testid="submenu">
                      <Menu.Item data-testid="item-4_1" onclick={onItemClick}>Item 4.1</Menu.Item>
                      <Menu.Item data-testid="item-4_2">Item 4.2</Menu.Item>
                      <Menu.SubmenuRoot {orientation} {closeParentOnEsc}>
                        <Menu.SubmenuTrigger
                          data-testid="nested-submenu-trigger"
                          openOnHover={submenuOpenOnHover}
                          delay={submenuDelay}
                          closeDelay={submenuCloseDelay}
                        >
                          Item 4.3
                        </Menu.SubmenuTrigger>
                        <Menu.Portal>
                          <Menu.Positioner>
                            <Menu.Popup data-testid="nested-submenu">
                              <Menu.Item data-testid="item-4_3_1">Item 4.3.1</Menu.Item>
                              <Menu.Item data-testid="item-4_3_2">Item 4.3.2</Menu.Item>
                            </Menu.Popup>
                          </Menu.Positioner>
                        </Menu.Portal>
                      </Menu.SubmenuRoot>
                    </Menu.Popup>
                  </Menu.Positioner>
                </Menu.Portal>
              </Menu.SubmenuRoot>
              <Menu.Item data-testid="item-5">Item 5</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      {#if mode === 'detached'}
        {#if customTriggerId}
          <Menu.Trigger {handle} {openOnHover} {delay} {closeDelay}>
            {#snippet render(props)}
              <button {...props} id={customTriggerId}>Toggle</button>
            {/snippet}
          </Menu.Trigger>
        {:else}
          <Menu.Trigger {handle} {openOnHover} {delay} {closeDelay}>Toggle</Menu.Trigger>
        {/if}
      {/if}
      <input type="text" data-testid="after" />
      <button type="button" data-testid="outside">Outside</button>
    </div>
  </DirectionProvider>
{:else if scenario === 'grouped'}
  <Menu.Root handle={mode === 'detached' ? handle : undefined}>
    {#if mode === 'contained'}
      <Menu.Trigger>Toggle</Menu.Trigger>
    {/if}
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Group>
            <Menu.Item>Apple</Menu.Item>
            <Menu.Item>Banana</Menu.Item>
          </Menu.Group>
          <Menu.Group>
            <Menu.Item>Cherry</Menu.Item>
          </Menu.Group>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  {#if mode === 'detached'}
    <Menu.Trigger {handle}>Toggle</Menu.Trigger>
  {/if}
{:else if scenario === 'css-hidden-items'}
  <Menu.Root handle={mode === 'detached' ? handle : undefined}>
    {#if mode === 'contained'}
      <Menu.Trigger>Toggle</Menu.Trigger>
    {/if}
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item data-testid="item-1" style="display: none">Item 1</Menu.Item>
          <Menu.Item data-testid="item-2">Item 2</Menu.Item>
          <Menu.Item data-testid="item-3">Item 3</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  {#if mode === 'detached'}
    <Menu.Trigger {handle}>Toggle</Menu.Trigger>
  {/if}
{:else if scenario === 'typeahead-basic'}
  <Menu.Root open handle={mode === 'detached' ? handle : undefined}>
    {#if mode === 'contained'}
      <Menu.Trigger>Toggle</Menu.Trigger>
    {/if}
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Aa</Menu.Item>
          <Menu.Item>Ba</Menu.Item>
          <Menu.Item>Bb</Menu.Item>
          <Menu.Item>Ca</Menu.Item>
          <Menu.Item>Cb</Menu.Item>
          <Menu.Item>Cd</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  {#if mode === 'detached'}
    <Menu.Trigger {handle}>Toggle</Menu.Trigger>
  {/if}
{:else if scenario === 'typeahead-hidden'}
  <Menu.Root open handle={mode === 'detached' ? handle : undefined}>
    {#if mode === 'contained'}
      <Menu.Trigger>Toggle</Menu.Trigger>
    {/if}
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item data-testid="item-hidden" style="display: none">Apple</Menu.Item>
          <Menu.Item data-testid="item-apricot">Apricot</Menu.Item>
          <Menu.Item data-testid="item-banana">Banana</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  {#if mode === 'detached'}
    <Menu.Trigger {handle}>Toggle</Menu.Trigger>
  {/if}
{:else if scenario === 'typeahead-natively-disabled'}
  <Menu.Root open handle={mode === 'detached' ? handle : undefined}>
    {#if mode === 'contained'}
      <Menu.Trigger>Toggle</Menu.Trigger>
    {/if}
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Apple</Menu.Item>
          <Menu.Item data-testid="item-banana" nativeButton>
            {#snippet render(props)}
              <button {...props} type="button" disabled>Banana</button>
            {/snippet}
          </Menu.Item>
          <Menu.Item data-testid="item-blueberry">Blueberry</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  {#if mode === 'detached'}
    <Menu.Trigger {handle}>Toggle</Menu.Trigger>
  {/if}
{:else if scenario === 'typeahead-label-prop'}
  <Menu.Root handle={mode === 'detached' ? handle : undefined}>
    {#if mode === 'contained'}
      <Menu.Trigger>Toggle</Menu.Trigger>
    {/if}
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item label="Aa">1</Menu.Item>
          <Menu.Item label="Ba">2</Menu.Item>
          <Menu.Item label="Bb">3</Menu.Item>
          <Menu.Item label="Ca">4</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  {#if mode === 'detached'}
    <Menu.Trigger {handle}>Toggle</Menu.Trigger>
  {/if}
{:else if scenario === 'typeahead-diacritics'}
  <Menu.Root open handle={mode === 'detached' ? handle : undefined}>
    {#if mode === 'contained'}
      <Menu.Trigger>Toggle</Menu.Trigger>
    {/if}
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Aa</Menu.Item>
          <Menu.Item>Ba</Menu.Item>
          <Menu.Item>Bb</Menu.Item>
          <Menu.Item>Bą</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  {#if mode === 'detached'}
    <Menu.Trigger {handle}>Toggle</Menu.Trigger>
  {/if}
{:else if scenario === 'typeahead-diacritics-start'}
  <Menu.Root open handle={mode === 'detached' ? handle : undefined}>
    {#if mode === 'contained'}
      <Menu.Trigger>Toggle</Menu.Trigger>
    {/if}
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Aa</Menu.Item>
          <Menu.Item>ąa</Menu.Item>
          <Menu.Item>ąb</Menu.Item>
          <Menu.Item>ąc</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  {#if mode === 'detached'}
    <Menu.Trigger {handle}>Toggle</Menu.Trigger>
  {/if}
{:else if scenario === 'typeahead-space-item'}
  <Menu.Root open handle={mode === 'detached' ? handle : undefined}>
    {#if mode === 'contained'}
      <Menu.Trigger>Toggle</Menu.Trigger>
    {/if}
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item onclick={onItemClick}>Item One</Menu.Item>
          <Menu.Item onclick={onItemClick}>Item Two</Menu.Item>
          <Menu.Item onclick={onItemClick}>Item Three</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  {#if mode === 'detached'}
    <Menu.Trigger {handle}>Toggle</Menu.Trigger>
  {/if}
{:else if scenario === 'typeahead-space-submenu'}
  <Menu.Root open handle={mode === 'detached' ? handle : undefined}>
    {#if mode === 'contained'}
      <Menu.Trigger>Toggle</Menu.Trigger>
    {/if}
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.SubmenuRoot>
            <Menu.SubmenuTrigger data-testid="submenu-trigger">Add to Playlist</Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup data-testid="submenu">
                  <Menu.Item>Add now</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  {#if mode === 'detached'}
    <Menu.Trigger {handle}>Toggle</Menu.Trigger>
  {/if}
{:else if scenario === 'typeahead-space-numeric'}
  <Menu.Root open handle={mode === 'detached' ? handle : undefined}>
    {#if mode === 'contained'}
      <Menu.Trigger>Toggle</Menu.Trigger>
    {/if}
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Item 1</Menu.Item>
          <Menu.Item data-testid="item-2">Item 2</Menu.Item>
          <Menu.Item>Item 3</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  {#if mode === 'detached'}
    <Menu.Trigger {handle}>Toggle</Menu.Trigger>
  {/if}
{:else if scenario === 'typeahead-space-numeric-submenu'}
  <Menu.Root open handle={mode === 'detached' ? handle : undefined}>
    {#if mode === 'contained'}
      <Menu.Trigger>Toggle</Menu.Trigger>
    {/if}
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Item 1</Menu.Item>
          <Menu.SubmenuRoot>
            <Menu.SubmenuTrigger data-testid="submenu-trigger">Item 2</Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup data-testid="submenu">
                  <Menu.Item>Nested 2.1</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
          <Menu.Item>Item 3</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  {#if mode === 'detached'}
    <Menu.Trigger {handle}>Toggle</Menu.Trigger>
  {/if}
{:else if scenario === 'nested-dialog'}
  <Menu.Root>
    <Menu.Trigger data-testid="menu-trigger">Open Menu</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup data-testid="menu-popup">
          <Menu.Item>Item 1</Menu.Item>
          <Dialog.Root>
            <Menu.Item closeOnClick={false} nativeButton data-testid="dialog-trigger">
              {#snippet render(props)}
                <Dialog.Trigger {...props}>Open Dialog</Dialog.Trigger>
              {/snippet}
            </Menu.Item>
            <Dialog.Portal>
              <Dialog.Popup data-testid="dialog-popup">
                <button type="button" data-testid="dialog-button">Dialog Button</button>
              </Dialog.Popup>
            </Dialog.Portal>
          </Dialog.Root>
          <Menu.Item>Item 2</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'nested-alert-dialog'}
  <Menu.Root>
    <Menu.Trigger data-testid="menu-trigger">Open Menu</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup data-testid="menu-popup">
          <Menu.Item>Item 1</Menu.Item>
          <AlertDialog.Root>
            <Menu.Item closeOnClick={false} nativeButton data-testid="alert-dialog-trigger">
              {#snippet render(props)}
                <AlertDialog.Trigger {...props}>Open Alert Dialog</AlertDialog.Trigger>
              {/snippet}
            </Menu.Item>
            <AlertDialog.Portal>
              <AlertDialog.Backdrop data-testid="alert-dialog-backdrop" />
              <AlertDialog.Popup data-testid="alert-dialog-popup">
                <AlertDialog.Close data-testid="alert-dialog-close">Close</AlertDialog.Close>
              </AlertDialog.Popup>
            </AlertDialog.Portal>
          </AlertDialog.Root>
          <Menu.Item>Item 2</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'programmatic-open'}
  <button type="button" onclick={() => (internalOpen = true)}>Open menu programmatically</button>
  <Menu.Root bind:open={internalOpen} triggerId="menu-trigger">
    <Menu.Trigger id="menu-trigger">Menu trigger</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner data-testid="menu-positioner">
        <Menu.Popup>
          <Menu.Item>Close menu</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'external-open'}
  <button type="button" onclick={() => (internalOpen = true)}>Show</button>
  <Menu.Root bind:open={internalOpen} handle={mode === 'detached' ? handle : undefined}>
    {#if mode === 'contained'}
      <Menu.Trigger>Toggle</Menu.Trigger>
    {/if}
    <Menu.Portal>
      <Menu.Positioner data-testid="menu-positioner">
        <Menu.Popup>
          <Menu.Item>Item 1</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  {#if mode === 'detached'}
    <Menu.Trigger {handle}>Toggle</Menu.Trigger>
  {/if}
{:else if scenario === 'disabled-all-items'}
  <Menu.Root open disabled {onOpenChange}>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item data-testid="item" onclick={onItemClick}>Item</Menu.Item>
          <Menu.CheckboxItem data-testid="checkbox-item">Checkbox item</Menu.CheckboxItem>
          <Menu.RadioGroup>
            <Menu.RadioItem data-testid="radio-item" value="radio">Radio item</Menu.RadioItem>
          </Menu.RadioGroup>
          <Menu.SubmenuRoot>
            <Menu.SubmenuTrigger data-testid="submenu-trigger" openOnHover={false}>
              Submenu
            </Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup data-testid="submenu-popup">
                  <Menu.Item>Nested item</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'dynamic-items'}
  <Menu.Root
    onOpenChange={(newOpen) => {
      if (newOpen) {
        setTimeout(() => {
          itemsFiltered = true;
        }, 0);
      }
    }}
    onOpenChangeComplete={(newOpen) => {
      if (!newOpen) {
        itemsFiltered = false;
      }
    }}
  >
    <Menu.Trigger>Toggle</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Add to Library</Menu.Item>
          {#if !itemsFiltered}
            <Menu.Item>Add to Playlist</Menu.Item>
            <Menu.Item>Play Next</Menu.Item>
            <Menu.Item>Play Last</Menu.Item>
          {/if}
          <Menu.Item>Favorite</Menu.Item>
          <Menu.Item>Share</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'highlight-events'}
  <Menu.Root {onItemHighlighted}>
    <Menu.Trigger>Toggle</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          {#if inserted}
            <Menu.Item>Archive</Menu.Item>
          {/if}
          <Menu.Item>One</Menu.Item>
          <Menu.Item>Two</Menu.Item>
          <Menu.SubmenuRoot>
            <Menu.SubmenuTrigger>Three</Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup>
                  <Menu.Item>Nested</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'escape-mouseleave-transition'}
  <style>
    .transition-test-indicator {
      transition:
        transform 100ms ease-out,
        opacity 100ms ease-out;
    }
    .transition-test-indicator[data-ending-style] {
      opacity: 0;
      transform: scale(0.98);
    }
  </style>
  <Menu.Root handle={mode === 'detached' ? handle : undefined}>
    {#if mode === 'contained'}
      <Menu.Trigger>Toggle</Menu.Trigger>
    {/if}
    <Menu.Portal>
      <Menu.Positioner data-testid="menu-positioner">
        <Menu.Popup data-testid="menu" class="transition-test-indicator">
          <Menu.Item data-testid="item-1">Item 1</Menu.Item>
          <Menu.Item data-testid="item-2">Item 2</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  {#if mode === 'detached'}
    <Menu.Trigger {handle}>Toggle</Menu.Trigger>
  {/if}
{:else if scenario === 'popover-nested-menu-tab'}
  <Popover.Root defaultOpen modal={false}>
    <Popover.Trigger>Open Popover</Popover.Trigger>
    <Popover.Portal keepMounted>
      <Popover.Positioner>
        <Popover.Popup data-testid="popover-popup">
          <button type="button" data-testid="before">Before</button>
          <Menu.Root>
            <Menu.Trigger>Menu</Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup>
                  <Menu.Item>Item</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
          <button type="button" data-testid="after">After</button>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'drag-release-dialog'}
  <Menu.Root>
    <Menu.Trigger>Open menu</Menu.Trigger>
    <Menu.Portal keepMounted>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item onclick={() => (dialogOpen = true)}>Open dialog</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  <Dialog.Root
    bind:open={dialogOpen}
    onOpenChange={(nextOpen, eventDetails) => {
      onOpenChange?.(nextOpen, eventDetails as any);
      dialogOpen = nextOpen;
    }}
  >
    <Dialog.Portal>
      <Dialog.Backdrop style="position: fixed; inset: 0" />
      <Dialog.Popup data-testid="dialog-popup">Dialog</Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'drag-outside-release'}
  <div>
    <Menu.Root {onOpenChange}>
      <Menu.Trigger>Toggle</Menu.Trigger>
      <Menu.Portal>
        <Menu.Backdrop />
        <Menu.Positioner>
          <Menu.Popup data-testid="menu">
            <Menu.Item data-testid="item-1">1</Menu.Item>
            <Menu.Item data-testid="item-2">2</Menu.Item>
            <Menu.Item data-testid="item-3">3</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
    <div data-testid="outside" style="margin-top: 200px; width: 200px; height: 200px;">Outside</div>
  </div>
{:else if scenario === 'nested-dialog-pointer-leave'}
  <Menu.Root>
    <Menu.Trigger data-testid="menu-trigger">Open Menu</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup data-testid="menu-popup">
          <Menu.Item>Item 1</Menu.Item>
          <Dialog.Root>
            <Menu.Item closeOnClick={false} data-testid="dialog-trigger">
              {#snippet render(itemProps)}
                <Dialog.Trigger nativeButton={false}>
                  {#snippet render(triggerProps)}
                    <div
                      {...triggerProps}
                      {...itemProps}
                      onclick={(e) => {
                        (triggerProps.onclick as ((ev: MouseEvent) => void) | undefined)?.(e);
                        (itemProps.onclick as ((ev: MouseEvent) => void) | undefined)?.(e);
                      }}
                    >
                      Open Dialog
                    </div>
                  {/snippet}
                </Dialog.Trigger>
              {/snippet}
            </Menu.Item>
            <Dialog.Portal>
              <Dialog.Popup data-testid="dialog-popup">
                <Dialog.Close data-testid="dialog-close">Close</Dialog.Close>
              </Dialog.Popup>
            </Dialog.Portal>
          </Dialog.Root>
          <Menu.Item>Item 2</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{/if}
