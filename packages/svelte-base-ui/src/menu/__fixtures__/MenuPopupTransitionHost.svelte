<script lang="ts">
  import { Menu } from '../index.js';
  import TrackedPopup from './TrackedPopup.svelte';
  import type { MenuPopupState } from '../types.js';

  let {
    scenario,
    controlled = false,
    keepMounted = false,
    defaultOpen = false,
    submenuDefaultOpen = false,
    submenuOpen,
    showSubmenuPopup = true,
    withEnterTransitionStyle = false,
    onState,
    onOpenChangeComplete,
  }: {
    scenario: string;
    controlled?: boolean;
    keepMounted?: boolean;
    defaultOpen?: boolean;
    submenuDefaultOpen?: boolean;
    submenuOpen?: boolean | undefined;
    showSubmenuPopup?: boolean;
    withEnterTransitionStyle?: boolean;
    onState?: (state: Pick<MenuPopupState, 'open' | 'transitionStatus'>) => void;
    onOpenChangeComplete?: (open: boolean) => void;
  } = $props();

  let internalOpen = $state<boolean | undefined>(undefined);
  const currentOpen = $derived(internalOpen ?? defaultOpen);
</script>

{#if scenario === 'transition-state'}
  <style>
    .transition-state-popup {
      opacity: 0;
      transition: opacity 10s linear;
    }
    .transition-state-popup[data-enter] {
      opacity: 1;
    }
  </style>
  <Menu.Root
    open={controlled ? currentOpen : undefined}
    {defaultOpen}
    onOpenChange={(next) => {
      internalOpen = next;
    }}
    {onOpenChangeComplete}
  >
    <Menu.Trigger>Toggle</Menu.Trigger>
    <Menu.Portal {keepMounted}>
      <Menu.Positioner>
        <Menu.Popup class="transition-state-popup">
          {#snippet render(props, state)}
            <TrackedPopup popupProps={props} {state} onState={(s) => onState?.(s)}>
              <Menu.Item>Item</Menu.Item>
            </TrackedPopup>
          {/snippet}
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'enter-transition-basic'}
  <Menu.Root {defaultOpen}>
    <Menu.Trigger>Trigger</Menu.Trigger>
    <Menu.Portal {keepMounted}>
      <Menu.Positioner>
        <Menu.Popup data-testid="menu-popup">
          <Menu.Item>Item</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'enter-transition-submenu'}
  {#if withEnterTransitionStyle}
    <style>
      [data-testid='submenu-popup'] {
        opacity: 1;
        transition: opacity 300ms linear;
      }
      [data-testid='submenu-popup'][data-starting-style] {
        opacity: 0;
      }
    </style>
  {/if}
  <Menu.Root {defaultOpen}>
    <Menu.Trigger>Trigger</Menu.Trigger>
    <Menu.Portal {keepMounted}>
      <Menu.Positioner>
        <Menu.Popup data-testid="menu-popup">
          <Menu.Item>Item</Menu.Item>
          <Menu.SubmenuRoot open={submenuOpen} defaultOpen={submenuDefaultOpen}>
            <Menu.SubmenuTrigger>Submenu</Menu.SubmenuTrigger>
            {#if showSubmenuPopup}
              <Menu.Portal>
                <Menu.Positioner>
                  <Menu.Popup data-testid="submenu-popup">
                    <Menu.Item>Sub item</Menu.Item>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            {/if}
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{/if}
