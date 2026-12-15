<script lang="ts">
  import { Menu } from '../index.js';
  import { ContextMenu } from '../../context-menu/index.js';
  import { Menubar } from '../../menubar/index.js';
  import { NavigationMenu } from '../../navigation-menu/index.js';
  import { DirectionProvider } from '../../direction-provider/index.js';

  let {
    mode = 'menu-basic',
    onSelect,
    onOpenChange,
    dir = 'ltr',
    popupAriaLabel,
  }: {
    mode?:
      | 'menu-basic'
      | 'menu-radio-group-label'
      | 'menu-inside-context'
      | 'context-checkbox'
      | 'menubar-roving'
      | 'menubar-disabled-middle'
      | 'menubar-vertical'
      | 'nav-menu';
    onSelect?: (name: string) => void;
    onOpenChange?: (open: boolean, details: any) => void;
    dir?: 'ltr' | 'rtl';
    popupAriaLabel?: string;
  } = $props();

  let radioVal = $state('a');
  let ctxChecked = $state(false);
</script>

<DirectionProvider direction={dir}>
  {#if mode === 'menu-basic'}
    <button type="button" data-testid="outside-before">Before</button>
    <Menu.Root {onOpenChange}>
      <Menu.Trigger data-testid="trigger">Open Menu</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup data-testid="popup" aria-label={popupAriaLabel}>
            <Menu.Item data-testid="item-1" onclick={() => onSelect?.('item-1')}>First</Menu.Item>
            <Menu.Item data-testid="item-2" onclick={() => onSelect?.('item-2')}>Second</Menu.Item>
            <Menu.SubmenuRoot>
              <Menu.SubmenuTrigger data-testid="sub-trigger">More</Menu.SubmenuTrigger>
              <Menu.Portal>
                <Menu.Positioner>
                  <Menu.Popup data-testid="sub-popup">
                    <Menu.Item data-testid="sub-item" onclick={() => onSelect?.('sub')}>
                      Sub
                    </Menu.Item>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.SubmenuRoot>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
    <button type="button" data-testid="outside-after">After</button>
  {:else if mode === 'menu-radio-group-label'}
    <Menu.Root defaultOpen>
      <Menu.Trigger data-testid="trigger">Align</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup data-testid="popup" aria-label={popupAriaLabel}>
            <Menu.RadioGroup bind:value={radioVal} data-testid="radio-group">
              <Menu.GroupLabel data-testid="radio-group-label">Alignment</Menu.GroupLabel>
              <Menu.RadioItem value="a" data-testid="radio-a">Left</Menu.RadioItem>
              <Menu.RadioItem value="b" data-testid="radio-b">Right</Menu.RadioItem>
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  {:else if mode === 'menu-inside-context'}
    <ContextMenu.Root>
      <ContextMenu.Trigger data-testid="ctx-trigger">
        <span>Row content</span>
        <Menu.Root>
          <Menu.Trigger data-testid="row-menu-trigger">⋯</Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner>
              <Menu.Popup data-testid="row-menu-popup">
                <Menu.Item data-testid="row-menu-item" onclick={() => onSelect?.('row')}>
                  Row Action
                </Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      </ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner>
          <ContextMenu.Popup data-testid="ctx-popup">
            <ContextMenu.Item data-testid="ctx-item" onclick={() => onSelect?.('ctx')}>
              Context Action
            </ContextMenu.Item>
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  {:else if mode === 'context-checkbox'}
    <ContextMenu.Root>
      <ContextMenu.Trigger data-testid="ctx-trigger">Right click area</ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner>
          <ContextMenu.Popup data-testid="ctx-popup">
            <ContextMenu.Item data-testid="ctx-delete" onclick={() => onSelect?.('delete')}>
              Delete
            </ContextMenu.Item>
            <ContextMenu.CheckboxItem
              data-testid="ctx-check"
              bind:checked={ctxChecked}
              onclick={() => onSelect?.('check')}
            >
              Show Hidden
            </ContextMenu.CheckboxItem>
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  {:else if mode === 'menubar-disabled-middle'}
    <Menubar data-testid="menubar">
      <Menu.Root>
        <Menu.Trigger data-testid="mb-file">File</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup data-testid="mb-file-popup">
              <Menu.Item>New</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <Menu.Root disabled>
        <Menu.Trigger data-testid="mb-edit">Edit</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup data-testid="mb-edit-popup">
              <Menu.Item>Undo</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <Menu.Root>
        <Menu.Trigger data-testid="mb-view">View</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup data-testid="mb-view-popup">
              <Menu.Item>Zoom</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </Menubar>
  {:else if mode === 'menubar-vertical'}
    <Menubar orientation="vertical" data-testid="menubar">
      <Menu.Root>
        <Menu.Trigger data-testid="mb-file">File</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup data-testid="mb-file-popup">
              <Menu.Item>New</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <Menu.Root>
        <Menu.Trigger data-testid="mb-view">View</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup data-testid="mb-view-popup">
              <Menu.Item>Zoom</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </Menubar>
  {:else if mode === 'menubar-roving'}
    <Menubar data-testid="menubar">
      <Menu.Root>
        <Menu.Trigger data-testid="mb-file">File</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup data-testid="mb-file-popup">
              <Menu.Item>New</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <Menu.Root>
        <Menu.Trigger data-testid="mb-edit">Edit</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup data-testid="mb-edit-popup">
              <Menu.Item>Undo</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <Menu.Root>
        <Menu.Trigger data-testid="mb-view">View</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup data-testid="mb-view-popup">
              <Menu.Item>Zoom</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </Menubar>
  {:else if mode === 'nav-menu'}
    <NavigationMenu.Root>
      <NavigationMenu.List>
        <NavigationMenu.Item value="docs">
          <NavigationMenu.Trigger data-testid="nav-trigger-docs">Docs</NavigationMenu.Trigger>
          <NavigationMenu.Content data-testid="nav-content-docs">
            <NavigationMenu.Link href="#intro" data-testid="nav-link-intro">
              Intro
            </NavigationMenu.Link>
          </NavigationMenu.Content>
        </NavigationMenu.Item>
        <NavigationMenu.Item value="blog">
          <NavigationMenu.Trigger data-testid="nav-trigger-blog">Blog</NavigationMenu.Trigger>
          <NavigationMenu.Content data-testid="nav-content-blog">
            <NavigationMenu.Link href="#post" data-testid="nav-link-post">Post</NavigationMenu.Link>
          </NavigationMenu.Content>
        </NavigationMenu.Item>
      </NavigationMenu.List>
      <NavigationMenu.Portal>
        <NavigationMenu.Positioner data-testid="nav-positioner">
          <NavigationMenu.Popup data-testid="nav-popup">
            <NavigationMenu.Viewport data-testid="nav-viewport" />
          </NavigationMenu.Popup>
        </NavigationMenu.Positioner>
      </NavigationMenu.Portal>
    </NavigationMenu.Root>
    <button type="button" data-testid="nav-outside">Outside</button>
  {/if}
</DirectionProvider>
