<script lang="ts">
  import { DirectionProvider } from '../../direction-provider/index.js';
  import { ContextMenu } from '../index.js';
  import type { ContextMenuPositionerProps, ContextMenuRootChangeEventDetails } from '../types.js';

  interface Props {
    scenario:
      | 'submenu-release'
      | 'submenu-no-activate'
      | 'basic'
      | 'disabled'
      | 'shift-tab'
      | 'submenu-close-key'
      | 'collision-flip';
    open?: boolean;
    direction?: 'ltr' | 'rtl';
    alignOffset?: number;
    anchor?: ContextMenuPositionerProps['anchor'];
    collisionAvoidance?: ContextMenuPositionerProps['collisionAvoidance'];
    popupStyle?: string;
    onOpenChange?: (open: boolean, details: ContextMenuRootChangeEventDetails) => void;
    submenuOnOpenChange?: (open: boolean, details: ContextMenuRootChangeEventDetails) => void;
  }

  let {
    scenario,
    open = undefined,
    direction = 'ltr',
    alignOffset = undefined,
    anchor = undefined,
    collisionAvoidance = undefined,
    popupStyle = undefined,
    onOpenChange = undefined,
    submenuOnOpenChange = undefined,
  }: Props = $props();
</script>

{#if scenario === 'submenu-release'}
  <ContextMenu.Root {onOpenChange}>
    <ContextMenu.Trigger data-testid="context-trigger">Surface</ContextMenu.Trigger>
    <ContextMenu.Portal>
      <ContextMenu.Positioner>
        <ContextMenu.Popup data-testid="context-root-popup">
          <ContextMenu.SubmenuRoot defaultOpen onOpenChange={submenuOnOpenChange}>
            <ContextMenu.SubmenuTrigger delay={1} data-testid="context-submenu-trigger">
              More options
            </ContextMenu.SubmenuTrigger>
            <ContextMenu.Portal>
              <ContextMenu.Positioner>
                <ContextMenu.Popup data-testid="context-submenu-popup">
                  <ContextMenu.Item data-testid="context-submenu-item">
                    Deep action
                  </ContextMenu.Item>
                </ContextMenu.Popup>
              </ContextMenu.Positioner>
            </ContextMenu.Portal>
          </ContextMenu.SubmenuRoot>
        </ContextMenu.Popup>
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  </ContextMenu.Root>
{:else if scenario === 'submenu-no-activate'}
  <ContextMenu.Root>
    <ContextMenu.Trigger data-testid="context-trigger">Surface</ContextMenu.Trigger>
    <ContextMenu.Portal>
      <ContextMenu.Positioner>
        <ContextMenu.Popup data-testid="context-root-popup">
          <ContextMenu.SubmenuRoot onOpenChange={submenuOnOpenChange}>
            <ContextMenu.SubmenuTrigger data-testid="context-submenu-trigger" openOnHover={false}>
              More options
            </ContextMenu.SubmenuTrigger>
            <ContextMenu.Portal>
              <ContextMenu.Positioner>
                <ContextMenu.Popup data-testid="context-submenu-popup">
                  <ContextMenu.Item>Deep action</ContextMenu.Item>
                </ContextMenu.Popup>
              </ContextMenu.Positioner>
            </ContextMenu.Portal>
          </ContextMenu.SubmenuRoot>
        </ContextMenu.Popup>
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  </ContextMenu.Root>
{:else if scenario === 'basic'}
  <ContextMenu.Root {onOpenChange}>
    <ContextMenu.Trigger data-testid="context-trigger">Surface</ContextMenu.Trigger>
    <ContextMenu.Portal>
      <ContextMenu.Positioner {alignOffset}>
        <ContextMenu.Popup data-testid="context-popup">
          <ContextMenu.Item data-testid="context-item">Action</ContextMenu.Item>
        </ContextMenu.Popup>
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  </ContextMenu.Root>
{:else if scenario === 'disabled'}
  <ContextMenu.Root disabled {onOpenChange}>
    <ContextMenu.Trigger data-testid="context-trigger">Surface</ContextMenu.Trigger>
    <ContextMenu.Portal>
      <ContextMenu.Positioner>
        <ContextMenu.Popup data-testid="context-popup">
          <ContextMenu.Item>Action</ContextMenu.Item>
        </ContextMenu.Popup>
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  </ContextMenu.Root>
{:else if scenario === 'shift-tab'}
  <ContextMenu.Root>
    <ContextMenu.Trigger>
      {#snippet render(props)}
        <button {...props} type="button">Surface</button>
      {/snippet}
    </ContextMenu.Trigger>
    <ContextMenu.Portal>
      <ContextMenu.Positioner>
        <ContextMenu.Popup>
          <ContextMenu.Item>Item</ContextMenu.Item>
        </ContextMenu.Popup>
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  </ContextMenu.Root>
{:else if scenario === 'submenu-close-key'}
  <DirectionProvider {direction}>
    <ContextMenu.Root {onOpenChange}>
      <ContextMenu.Trigger data-testid="context-trigger">Surface</ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner>
          <ContextMenu.Popup data-testid="context-popup">
            <ContextMenu.Item>Top item</ContextMenu.Item>
            <ContextMenu.SubmenuRoot>
              <ContextMenu.SubmenuTrigger>More</ContextMenu.SubmenuTrigger>
              <ContextMenu.Portal>
                <ContextMenu.Positioner>
                  <ContextMenu.Popup data-testid="submenu-popup">
                    <ContextMenu.Item>Sub item</ContextMenu.Item>
                  </ContextMenu.Popup>
                </ContextMenu.Positioner>
              </ContextMenu.Portal>
            </ContextMenu.SubmenuRoot>
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  </DirectionProvider>
{:else if scenario === 'collision-flip'}
  <div style="position: fixed; bottom: 0; left: 0; right: 0; height: 50px;">
    <ContextMenu.Root {open}>
      <ContextMenu.Trigger data-testid="context-trigger">Surface</ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner data-testid="positioner" {collisionAvoidance} {anchor}>
          <ContextMenu.Popup data-testid="context-popup" style={popupStyle}>
            <ContextMenu.Item>Action 1</ContextMenu.Item>
            <ContextMenu.Item>Action 2</ContextMenu.Item>
            <ContextMenu.Item>Action 3</ContextMenu.Item>
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  </div>
{/if}
