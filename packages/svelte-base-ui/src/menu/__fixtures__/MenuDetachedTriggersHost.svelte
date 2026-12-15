<script lang="ts">
  import { Menu, createMenuHandle } from '../index.js';
  import type { MenuPopupState } from '../types.js';

  let {
    scenario,
    mode = 'contained',
    openOnHover = false,
    onPopupState,
    onSubmenuItemClick,
    onOpenedTriggerId,
    onCloseRequested,
    switchDuration = 200,
    commitDelay = 400,
  }: {
    scenario: string;
    mode?: 'contained' | 'detached';
    openOnHover?: boolean;
    onPopupState?: (state: MenuPopupState) => void;
    onSubmenuItemClick?: () => void;
    onOpenedTriggerId?: (id: string | undefined) => void;
    onCloseRequested?: () => void;
    switchDuration?: number;
    commitDelay?: number;
  } = $props();

  const handle = createMenuHandle<number>();
  let controlledOpen = $state(false);
  let activeTrigger = $state<string | null>(null);
</script>

{#if scenario === 'hover-detached-triggers'}
  <div style="position: relative; width: 400px; height: 200px">
    <style>
      .positioner {
        transition:
          top 120ms linear,
          left 120ms linear,
          transform 120ms linear;
      }
      .popup {
        opacity: 1;
        transition: opacity 250ms linear;
      }
      .popup[data-ending-style] {
        opacity: 0;
      }
      .positioner[data-instant],
      .popup[data-instant] {
        transition: none;
      }
    </style>

    <Menu.Trigger
      {handle}
      payload={1}
      openOnHover
      delay={0}
      style="position: absolute; top: 20px; left: 20px"
    >
      Trigger 1
    </Menu.Trigger>
    <Menu.Trigger
      {handle}
      payload={2}
      openOnHover
      delay={0}
      style="position: absolute; top: 20px; left: 220px"
    >
      Trigger 2
    </Menu.Trigger>

    <Menu.Root {handle}>
      {#snippet children({ payload })}
        <Menu.Portal>
          <Menu.Positioner data-testid="positioner" class="positioner">
            <Menu.Popup
              data-testid="popup"
              class={(state) => {
                onPopupState?.(state);
                return 'popup';
              }}
            >
              <Menu.Item data-testid="content">{payload}</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      {/snippet}
    </Menu.Root>
  </div>
{:else if scenario === 'late-controlled-close'}
  <div style="position: relative; width: 400px; height: 200px">
    {@html `<style>
      .positioner-late {
        transition:
          top ${switchDuration}ms linear,
          left ${switchDuration}ms linear,
          transform ${switchDuration}ms linear;
      }
      .popup-late {
        opacity: 1;
        transition: opacity 250ms linear;
      }
      .popup-late[data-ending-style] {
        opacity: 0;
      }
      .positioner-late[data-instant],
      .popup-late[data-instant] {
        transition: none;
      }
    </style>`}

    <Menu.Root
      bind:open={() => controlledOpen, () => {}}
      triggerId={activeTrigger}
      onOpenChange={(nextOpen, details) => {
        if (nextOpen) {
          onOpenedTriggerId?.(details.trigger?.id);
          activeTrigger = details.trigger?.id ?? null;
          controlledOpen = true;
          return;
        }
        onCloseRequested?.();
        setTimeout(() => {
          controlledOpen = false;
        }, commitDelay);
      }}
    >
      <Menu.Trigger
        id="trigger-1"
        openOnHover
        delay={0}
        style="position: absolute; top: 20px; left: 20px"
      >
        Trigger 1
      </Menu.Trigger>
      <Menu.Trigger
        id="trigger-2"
        openOnHover
        delay={0}
        style="position: absolute; top: 20px; left: 220px"
      >
        Trigger 2
      </Menu.Trigger>

      <Menu.Portal>
        <Menu.Positioner data-testid="positioner" class="positioner-late">
          <Menu.Popup
            data-testid="popup"
            class={(state) => {
              onPopupState?.(state);
              return 'popup-late';
            }}
          >
            <Menu.Item>Item</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </div>
{:else if scenario === 'two-trigger-nested'}
  {#if mode === 'detached'}
    <Menu.Trigger {handle}>Trigger 1</Menu.Trigger>
    <Menu.Trigger {handle}>Trigger 2</Menu.Trigger>
  {/if}
  <Menu.Root handle={mode === 'detached' ? handle : undefined}>
    {#if mode === 'contained'}
      <Menu.Trigger>Trigger 1</Menu.Trigger>
      <Menu.Trigger>Trigger 2</Menu.Trigger>
    {/if}
    <Menu.Portal>
      <Menu.Positioner data-testid="menu">
        <Menu.Popup>
          <Menu.Item>Standalone</Menu.Item>
          <Menu.SubmenuRoot>
            <Menu.SubmenuTrigger data-testid="submenu-trigger" {openOnHover}>
              More
            </Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner data-testid="submenu">
                <Menu.Popup>
                  <Menu.Item data-testid="submenu-item" onclick={onSubmenuItemClick}>
                    Nested
                  </Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'two-trigger-deep-nested'}
  <div>
    {#if mode === 'detached'}
      <Menu.Trigger {handle}>Trigger 1</Menu.Trigger>
      <Menu.Trigger {handle}>Trigger 2</Menu.Trigger>
    {/if}
    <Menu.Root handle={mode === 'detached' ? handle : undefined}>
      {#if mode === 'contained'}
        <Menu.Trigger>Trigger 1</Menu.Trigger>
        <Menu.Trigger>Trigger 2</Menu.Trigger>
      {/if}
      <Menu.Portal>
        <Menu.Positioner data-testid="level-1">
          <Menu.Popup>
            <Menu.Item>Item 1</Menu.Item>
            <Menu.SubmenuRoot>
              <Menu.SubmenuTrigger data-testid="submenu-trigger-1">Level 2</Menu.SubmenuTrigger>
              <Menu.Portal>
                <Menu.Positioner data-testid="level-2">
                  <Menu.Popup>
                    <Menu.Item>Item 2</Menu.Item>
                    <Menu.SubmenuRoot>
                      <Menu.SubmenuTrigger data-testid="submenu-trigger-2">
                        Level 3
                      </Menu.SubmenuTrigger>
                      <Menu.Portal>
                        <Menu.Positioner data-testid="level-3">
                          <Menu.Popup>
                            <Menu.Item>Deep Item</Menu.Item>
                          </Menu.Popup>
                        </Menu.Positioner>
                      </Menu.Portal>
                    </Menu.SubmenuRoot>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.SubmenuRoot>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
    <button type="button" data-testid="outside">Outside</button>
  </div>
{/if}
