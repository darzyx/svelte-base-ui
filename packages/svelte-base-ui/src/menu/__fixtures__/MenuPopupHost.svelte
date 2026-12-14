<script lang="ts">
  import { Toolbar } from '../../toolbar/index.js';
  import { Menu } from '../index.js';

  let {
    scenario,
    ariaLabel,
    ariaLabelledBy,
    finalFocus,
    onParentKeyDown,
  }: {
    scenario: string;
    ariaLabel?: string | undefined;
    ariaLabelledBy?: string | undefined;
    finalFocus?: any;
    onParentKeyDown?: (event: KeyboardEvent) => void;
  } = $props();

  let toolbarHost = $state<HTMLDivElement | null>(null);
</script>

{#if scenario === 'aria-label-prop'}
  <Menu.Root open>
    <Menu.Trigger>Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup aria-label={ariaLabel} aria-labelledby={ariaLabelledBy}>
          <Menu.Item>One</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'aria-label-render'}
  <Menu.Root open>
    <Menu.Trigger>Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          {#snippet render(props)}
            <div {...props} aria-labelledby="custom-heading">
              <Menu.Item>One</Menu.Item>
            </div>
          {/snippet}
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'toolbar-composite'}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div bind:this={toolbarHost} onkeydown={onParentKeyDown}>
    <Toolbar.Root>
      <Menu.Root>
        <Menu.Trigger>Open</Menu.Trigger>
        <Menu.Portal keepMounted container={toolbarHost}>
          <Menu.Positioner>
            <Menu.Popup data-testid="popup">
              <Menu.Item>One</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </Toolbar.Root>
  </div>
{:else if scenario === 'custom-button-content'}
  <Menu.Root>
    <Menu.Trigger>Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <button type="button">Custom</button>
          <Menu.Item>One</Menu.Item>
          <Menu.Item>Two</Menu.Item>
          <Menu.Item>Three</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'custom-link-content'}
  <Menu.Root>
    <Menu.Trigger>Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <a href="#profile">Profile</a>
          <Menu.Item>One</Menu.Item>
          <Menu.Item>Two</Menu.Item>
          <Menu.Item>Three</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'custom-content-last-only'}
  <Menu.Root>
    <Menu.Trigger>Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>One</Menu.Item>
          <Menu.Item>Two</Menu.Item>
          <Menu.Item>Three</Menu.Item>
          <button type="button">Footer</button>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'custom-input-content'}
  <Menu.Root>
    <Menu.Trigger>Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <input aria-label="Search" />
          <Menu.Item>One</Menu.Item>
          <Menu.Item>Two</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'custom-id'}
  <Menu.Root open>
    <Menu.Trigger>Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup id="custom-menu-id">
          <Menu.Item>One</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'final-focus'}
  <Menu.Root>
    <Menu.Trigger>Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup {finalFocus}>
          <Menu.Item>Close</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{/if}
