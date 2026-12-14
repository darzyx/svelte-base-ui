<script lang="ts">
  import { ContextMenu } from '../../context-menu/index.js';
  import { Menubar } from '../../menubar/index.js';
  import { Menu } from '../index.js';
  import type {
    Align,
    AnchorProp,
    CollisionAvoidance,
    OffsetFunction,
    Side,
  } from '../../internals/createAnchorPositioning.svelte.js';

  let {
    scenario,
    open = $bindable<boolean | undefined>(true),
    modal = false,
    keepMounted = false,
    anchor: anchorProp,
    side,
    align,
    sideOffset,
    alignOffset,
    collisionAvoidance,
    orientation = 'horizontal',
    onSubmenuOpenChange,
  }: {
    scenario: string;
    open?: boolean | undefined;
    modal?: boolean;
    keepMounted?: boolean;
    anchor?: AnchorProp;
    side?: Side;
    align?: Align;
    sideOffset?: number | OffsetFunction;
    alignOffset?: number | OffsetFunction;
    collisionAvoidance?: CollisionAvoidance;
    orientation?: 'horizontal' | 'vertical';
    onSubmenuOpenChange?: (open: boolean, details: any) => void;
  } = $props();

  let anchorEl = $state<HTMLDivElement | null>(null);
  let useAnchor = $state(true);
</script>

{#if scenario === 'missing-portal'}
  <Menu.Root open>
    <Menu.Positioner />
  </Menu.Root>
{:else if scenario === 'plain-menu'}
  <Menu.Root open>
    <Menu.Trigger>Actions</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup />
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'filter-menu'}
  <Menu.FilterProvider>
    <Menu.Root open>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter" />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'context-menu'}
  <ContextMenu.Root open>
    <ContextMenu.Portal>
      <ContextMenu.Positioner {side} {align} {sideOffset} {alignOffset} {collisionAvoidance}>
        <ContextMenu.Popup>Popup</ContextMenu.Popup>
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  </ContextMenu.Root>
{:else if scenario === 'context-menu-submenu'}
  <ContextMenu.Root open>
    <ContextMenu.SubmenuRoot defaultOpen>
      <ContextMenu.Portal>
        <ContextMenu.Positioner>
          <ContextMenu.Popup>Popup</ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.SubmenuRoot>
  </ContextMenu.Root>
{:else if scenario === 'controlled-parent-submenu'}
  <Menu.Root {open}>
    <Menu.Trigger>Open</Menu.Trigger>
    <Menu.Portal keepMounted>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.SubmenuRoot defaultOpen onOpenChange={onSubmenuOpenChange}>
            <Menu.SubmenuTrigger>More</Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup data-testid="submenu-popup" />
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'anchor-ref'}
  <div style="margin: 50px">
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner
          side="bottom"
          align="start"
          anchor={anchorEl}
          arrowPadding={0}
          data-testid="positioner"
        >
          <Menu.Popup>
            <Menu.Item>1</Menu.Item>
            <Menu.Item>2</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
    <div data-testid="anchor" style="margin-top: 100px" bind:this={anchorEl}></div>
  </div>
{:else if scenario === 'anchor-element'}
  <div style="margin: 50px">
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner
          side="bottom"
          align="start"
          anchor={anchorEl}
          arrowPadding={0}
          data-testid="positioner"
        >
          <Menu.Popup>
            <Menu.Item>1</Menu.Item>
            <Menu.Item>2</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
    <div data-testid="anchor" style="margin-top: 100px" bind:this={anchorEl}></div>
  </div>
{:else if scenario === 'anchor-function'}
  <div style="margin: 50px">
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner
          side="bottom"
          align="start"
          anchor={() => anchorEl}
          arrowPadding={0}
          data-testid="positioner"
        >
          <Menu.Popup>
            <Menu.Item>1</Menu.Item>
            <Menu.Item>2</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
    <div data-testid="anchor" style="margin-top: 100px" bind:this={anchorEl}></div>
  </div>
{:else if scenario === 'anchor-prop'}
  <div style="margin: 50px">
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner
          side="bottom"
          align="start"
          anchor={anchorProp}
          arrowPadding={0}
          data-testid="positioner"
        >
          <Menu.Popup>
            <Menu.Item>1</Menu.Item>
            <Menu.Item>2</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </div>
{:else if scenario === 'anchor-toggle'}
  <div style="margin: 50px">
    <button type="button" onclick={() => (useAnchor = false)}>undefined</button>
    <button type="button" onclick={() => (useAnchor = true)}>ref</button>
    <Menu.Root open>
      <Menu.Trigger>trigger</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner
          side="bottom"
          align="start"
          anchor={useAnchor ? anchorEl : undefined}
          arrowPadding={0}
          data-testid="positioner"
        >
          <Menu.Popup>
            <Menu.Item>1</Menu.Item>
            <Menu.Item>2</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
    <div
      data-testid="anchor"
      style="margin-top: 100px; width: 10px; height: 10px"
      bind:this={anchorEl}
    ></div>
  </div>
{:else if scenario === 'keep-mounted'}
  <Menu.Root {modal}>
    <Menu.Trigger>Toggle</Menu.Trigger>
    <Menu.Portal {keepMounted}>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>1</Menu.Item>
          <Menu.Item>2</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'menubar-parent'}
  <Menubar {orientation}>
    <Menu.Root open>
      <Menu.Trigger nativeButton={false} style="width: 72px; height: 36px">
        {#snippet render(props)}
          <div {...props}>File</div>
        {/snippet}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner {sideOffset}>
          <Menu.Popup style="width: 52px; height: 24px">Open</Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menubar>
{/if}
