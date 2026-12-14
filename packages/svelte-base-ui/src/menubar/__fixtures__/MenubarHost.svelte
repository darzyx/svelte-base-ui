<script lang="ts">
  import { untrack } from 'svelte';
  import { Menubar } from '../index.js';
  import { useMenubarContext } from '../MenubarContext.svelte.js';
  import { Menu } from '../../menu/index.js';
  import { DirectionProvider } from '../../direction-provider/index.js';
  import type { MenuRootChangeEventDetails } from '../../menu/types.js';

  interface Props {
    variant?:
      | 'contained'
      | 'detached'
      | 'multiple-contained'
      | 'missing-context'
      | 'triggerless'
      | 'spy-submenu'
      | 'vertical-nav'
      | 'vertical-direction'
      | 'first-disabled'
      | 'menubar-disabled-open'
      | 'scroll-lock-wide'
      | 'scroll-lock-narrow'
      | 'scroll-lock-handoff'
      | 'filterable'
      | 'outside-wrapper';
    innerVariant?: 'contained' | 'detached' | 'multiple-contained';
    orientation?: 'horizontal' | 'vertical';
    loopFocus?: boolean;
    disabled?: boolean;
    modal?: boolean;
    direction?: 'ltr' | 'rtl';
    rootOnOpenChange?: (open: boolean, details: MenuRootChangeEventDetails) => void;
    submenuOnOpenChange?: (open: boolean, details: MenuRootChangeEventDetails) => void;
    nextOnOpenChange?: (open: boolean, details: MenuRootChangeEventDetails) => void;
    onItemClick?: () => void;
  }

  let {
    variant = 'contained',
    innerVariant = 'contained',
    orientation = 'horizontal',
    loopFocus = true,
    disabled = false,
    modal = true,
    direction = 'ltr',
    rootOnOpenChange = undefined,
    submenuOnOpenChange = undefined,
    nextOnOpenChange = undefined,
    onItemClick = undefined,
  }: Props = $props();

  if (untrack(() => variant) === 'missing-context') {
    useMenubarContext();
  }

  type MenuKey = 'file' | 'edit' | 'view';
  const detachedHandle = Menu.createHandle<MenuKey>();

  let triggerlessOpen = $state(true);
</script>

{#snippet renderMenuItems(key: MenuKey | undefined)}
  {#if key === 'file'}
    <Menu.Item data-testid="file-item-1">Open</Menu.Item>
    <Menu.Item data-testid="file-item-2">Save</Menu.Item>
    <Menu.SubmenuRoot>
      <Menu.SubmenuTrigger data-testid="share-trigger">Share</Menu.SubmenuTrigger>
      <Menu.Portal>
        <Menu.Positioner data-testid="share-menu">
          <Menu.Popup>
            <Menu.Item data-testid="share-item-1">Email</Menu.Item>
            <Menu.Item data-testid="share-item-2">Print</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.SubmenuRoot>
  {:else if key === 'edit'}
    <Menu.Item data-testid="edit-item-1">Copy</Menu.Item>
    <Menu.Item data-testid="edit-item-2">Paste</Menu.Item>
  {:else if key === 'view'}
    <Menu.Item data-testid="view-item-1">Zoom In</Menu.Item>
    <Menu.Item data-testid="view-item-2">Zoom Out</Menu.Item>
    <Menu.SubmenuRoot>
      <Menu.SubmenuTrigger data-testid="layout-trigger">Layout</Menu.SubmenuTrigger>
      <Menu.Portal>
        <Menu.Positioner data-testid="layout-menu">
          <Menu.Popup>
            <Menu.RadioGroup defaultValue="single">
              <Menu.RadioItem value="single" data-testid="layout-item-1">
                Single column
              </Menu.RadioItem>
              <Menu.RadioItem value="two" data-testid="layout-item-2">
                Two columns
              </Menu.RadioItem>
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.SubmenuRoot>
  {/if}
{/snippet}

{#snippet renderMenubarVariant(v: 'contained' | 'detached' | 'multiple-contained')}
  {#if v === 'contained'}
    <Menubar {orientation} {loopFocus} {disabled} {modal} style="max-width: 25vw; display: flex;">
      <Menu.Root>
        <Menu.Trigger data-testid="file-trigger">File</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner data-testid="file-menu">
            <Menu.Popup>{@render renderMenuItems('file')}</Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <Menu.Root>
        <Menu.Trigger data-testid="edit-trigger">Edit</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner data-testid="edit-menu">
            <Menu.Popup>{@render renderMenuItems('edit')}</Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <Menu.Root>
        <Menu.Trigger data-testid="view-trigger">View</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner data-testid="view-menu">
            <Menu.Popup>{@render renderMenuItems('view')}</Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </Menubar>
  {:else if v === 'detached'}
    <Menubar {orientation} {loopFocus} {disabled} {modal} style="max-width: 25vw; display: flex;">
      <Menu.Trigger handle={detachedHandle} payload="file" data-testid="file-trigger">
        File
      </Menu.Trigger>
      <Menu.Trigger handle={detachedHandle} payload="edit" data-testid="edit-trigger">
        Edit
      </Menu.Trigger>
      <Menu.Trigger handle={detachedHandle} payload="view" data-testid="view-trigger">
        View
      </Menu.Trigger>
    </Menubar>
    <Menu.Root handle={detachedHandle}>
      {#snippet children({ payload })}
        <Menu.Portal>
          <Menu.Positioner data-testid={payload ? `${payload}-menu` : undefined}>
            <Menu.Popup>{@render renderMenuItems(payload)}</Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      {/snippet}
    </Menu.Root>
  {:else}
    <Menubar {orientation} {loopFocus} {disabled} {modal} style="max-width: 25vw; display: flex;">
      <Menu.Root>
        {#snippet children({ payload })}
          <Menu.Trigger payload="file" data-testid="file-trigger">File</Menu.Trigger>
          <Menu.Trigger payload="edit" data-testid="edit-trigger">Edit</Menu.Trigger>
          <Menu.Trigger payload="view" data-testid="view-trigger">View</Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner data-testid={payload ? `${payload}-menu` : undefined}>
              <Menu.Popup>{@render renderMenuItems(payload as MenuKey | undefined)}</Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        {/snippet}
      </Menu.Root>
    </Menubar>
  {/if}
{/snippet}

{#if variant === 'contained' || variant === 'detached' || variant === 'multiple-contained'}
  {@render renderMenubarVariant(variant)}
{:else if variant === 'outside-wrapper'}
  <div>
    {@render renderMenubarVariant(innerVariant)}
    <button data-testid="outside" type="button">Outside</button>
  </div>
{:else if variant === 'triggerless'}
  <button data-testid="outside" type="button">Outside</button>
  <Menubar>
    <Menu.Root bind:open={triggerlessOpen}>
      <Menu.Portal keepMounted>
        <Menu.Positioner>
          <Menu.Popup data-testid="triggerless-menu">
            <Menu.Item>Item</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menubar>
{:else if variant === 'spy-submenu'}
  <Menubar>
    <Menu.Root onOpenChange={rootOnOpenChange}>
      <Menu.Trigger data-testid="menubar-file-trigger">File</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner data-testid="menubar-file-menu">
          <Menu.Popup>
            <Menu.Item data-testid="menubar-file-item">Item 1</Menu.Item>
            <Menu.SubmenuRoot onOpenChange={submenuOnOpenChange}>
              <Menu.SubmenuTrigger data-testid="menubar-submenu-trigger">Share</Menu.SubmenuTrigger>
              <Menu.Portal>
                <Menu.Positioner data-testid="menubar-submenu-menu">
                  <Menu.Popup>
                    <Menu.Item data-testid="menubar-submenu-item">Email</Menu.Item>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.SubmenuRoot>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
    <Menu.Root onOpenChange={nextOnOpenChange}>
      <Menu.Trigger data-testid="menubar-next-trigger">Edit</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner data-testid="menubar-next-menu">
          <Menu.Popup>
            <Menu.Item>Edit Item</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menubar>
{:else if variant === 'vertical-nav'}
  <Menubar orientation="vertical">
    <Menu.Root>
      <Menu.Trigger data-testid="first-trigger">File</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Item>New</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
    <Menu.Root>
      <Menu.Trigger data-testid="second-trigger">Edit</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Item>Undo</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menubar>
{:else if variant === 'vertical-direction'}
  <DirectionProvider {direction}>
    <Menubar orientation="vertical">
      <Menu.Root>
        <Menu.Trigger data-testid="first-trigger">File</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup>
              <Menu.Item>New</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </Menubar>
  </DirectionProvider>
{:else if variant === 'first-disabled'}
  <Menubar style="display: flex;">
    <Menu.Root>
      <Menu.Trigger disabled data-testid="file-trigger">File</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Item>Open</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
    <Menu.Root>
      <Menu.Trigger data-testid="edit-trigger">Edit</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Item>Copy</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menubar>
{:else if variant === 'menubar-disabled-open'}
  <Menubar disabled>
    <Menu.Root open>
      <Menu.Trigger data-testid="file-trigger">File</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Item data-testid="file-item" onclick={onItemClick}>Open</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menubar>
{:else if variant === 'scroll-lock-wide'}
  <Menubar modal style="display: flex;">
    <Menu.Root>
      <Menu.Trigger data-testid="file-trigger">File</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner data-testid="file-menu" style="width: calc(100vw - 10px);">
          <Menu.Popup>
            <Menu.Item>Open</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menubar>
{:else if variant === 'scroll-lock-narrow'}
  <Menubar modal style="display: flex;">
    <Menu.Root>
      <Menu.Trigger data-testid="file-trigger">File</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner data-testid="file-menu" style="width: 240px;">
          <Menu.Popup>
            <Menu.Item>Open</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menubar>
{:else if variant === 'scroll-lock-handoff'}
  <Menubar modal style="display: flex;">
    <Menu.Root>
      <Menu.Trigger data-testid="file-trigger">File</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner data-testid="file-menu" style="width: calc(100vw - 10px);">
          <Menu.Popup>
            <Menu.Item>Open</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
    <Menu.Root>
      <Menu.Trigger data-testid="edit-trigger">Edit</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner data-testid="edit-menu" style="width: 240px;">
          <Menu.Popup>
            <Menu.Item>Copy</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menubar>
{:else if variant === 'filterable'}
  <Menubar {orientation}>
    <Menu.FilterProvider>
      <Menu.Root>
        <Menu.Trigger>File</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup>
              <Menu.Input aria-label="Filter file actions" />
              <Menu.List>
                <Menu.Item>New file</Menu.Item>
                <Menu.Item>Open file</Menu.Item>
              </Menu.List>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </Menu.FilterProvider>
    <Menu.Root>
      <Menu.Trigger>Edit</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Item>Copy</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menubar>
{/if}
