<script lang="ts">
  import { NavigationMenu } from '../index.js';
  import { DirectionProvider } from '../../direction-provider/index.js';

  let {
    scenario = 'disabled-toggle',
    registerNavigate,
  }: {
    scenario?:
      | 'disabled-toggle'
      | 'rtl-vertical'
      | 'keyboard-keep-focus'
      | 'focus-and-height'
      | 'positioner-width'
      | 'reposition-hover'
      | 'rapid-hover-sizing'
      | 'active-item-drops-trigger'
      | 'sweep-without-opening';
    registerNavigate?: (navigate: () => void) => void;
  } = $props();

  let disabled = $state(true);
  let isProductExpanded = $state(false);
  let activeDropValue = $state<string | null>(null);
  let aIsActive = $state(false);

  $effect(() => {
    registerNavigate?.(() => {
      activeDropValue = null;
      aIsActive = true;
    });
  });

  const rapidHoverAnimationStyles = `
    .test-navigation-menu-popup {
      transition:
        width 350ms cubic-bezier(0.22, 1, 0.36, 1),
        height 350ms cubic-bezier(0.22, 1, 0.36, 1);
      width: var(--popup-width);
      height: var(--popup-height);
    }
  `;
</script>

{#if scenario === 'disabled-toggle'}
  <div>
    <NavigationMenu.Root>
      <NavigationMenu.List>
        <NavigationMenu.Item>
          <NavigationMenu.Trigger {disabled} data-testid="trigger">Overview</NavigationMenu.Trigger>
        </NavigationMenu.Item>
      </NavigationMenu.List>
    </NavigationMenu.Root>
    <button type="button" onclick={() => (disabled = false)}>enable</button>
  </div>
{:else if scenario === 'rtl-vertical'}
  <DirectionProvider direction="rtl">
    <NavigationMenu.Root orientation="vertical">
      <NavigationMenu.List>
        <NavigationMenu.Item>
          <NavigationMenu.Trigger>Overview</NavigationMenu.Trigger>
          <NavigationMenu.Content>
            <NavigationMenu.Link href="#">Quick Start</NavigationMenu.Link>
          </NavigationMenu.Content>
        </NavigationMenu.Item>
      </NavigationMenu.List>
      <NavigationMenu.Portal>
        <NavigationMenu.Positioner>
          <NavigationMenu.Popup>
            <NavigationMenu.Viewport />
          </NavigationMenu.Popup>
        </NavigationMenu.Positioner>
      </NavigationMenu.Portal>
    </NavigationMenu.Root>
  </DirectionProvider>
{:else if scenario === 'keyboard-keep-focus'}
  <NavigationMenu.Root>
    <NavigationMenu.List>
      <NavigationMenu.Item>
        <NavigationMenu.Trigger>Overview</NavigationMenu.Trigger>
        <NavigationMenu.Content>
          <NavigationMenu.Link href="#quick-start">Quick Start</NavigationMenu.Link>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <NavigationMenu.Portal>
      <NavigationMenu.Positioner>
        <NavigationMenu.Popup>
          <NavigationMenu.Viewport />
        </NavigationMenu.Popup>
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
{:else if scenario === 'focus-and-height'}
  <NavigationMenu.Root>
    <NavigationMenu.List>
      <NavigationMenu.Item>
        <NavigationMenu.Trigger>Overview</NavigationMenu.Trigger>
        <NavigationMenu.Content>
          <NavigationMenu.Link href="#">Quick Start</NavigationMenu.Link>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
      <NavigationMenu.Item>
        <NavigationMenu.Trigger>Handbook</NavigationMenu.Trigger>
        <NavigationMenu.Content>
          <NavigationMenu.Link href="#">Styling Base UI components</NavigationMenu.Link>
        </NavigationMenu.Content>
        <NavigationMenu.Content>
          <NavigationMenu.Link href="#">Second Link</NavigationMenu.Link>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <NavigationMenu.Portal>
      <NavigationMenu.Positioner data-testid="positioner">
        <NavigationMenu.Popup>
          <NavigationMenu.Viewport />
        </NavigationMenu.Popup>
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
{:else if scenario === 'positioner-width'}
  <NavigationMenu.Root>
    <NavigationMenu.List>
      <NavigationMenu.Item>
        <NavigationMenu.Trigger>noContent</NavigationMenu.Trigger>
      </NavigationMenu.Item>
      <NavigationMenu.Item>
        <NavigationMenu.Trigger>withContent</NavigationMenu.Trigger>
        <NavigationMenu.Content>
          <NavigationMenu.Link href="#">Styling Base UI components</NavigationMenu.Link>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <NavigationMenu.Portal>
      <NavigationMenu.Positioner data-testid="positioner">
        <NavigationMenu.Popup>
          <NavigationMenu.Viewport />
        </NavigationMenu.Popup>
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
{:else if scenario === 'reposition-hover'}
  <NavigationMenu.Root>
    <NavigationMenu.List style="display: flex;">
      <NavigationMenu.Item>
        <NavigationMenu.Trigger>Overview</NavigationMenu.Trigger>
        <NavigationMenu.Content>
          <NavigationMenu.Link href="#">Overview Link</NavigationMenu.Link>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
      <NavigationMenu.Item>
        <NavigationMenu.Trigger>Handbook</NavigationMenu.Trigger>
        <NavigationMenu.Content>
          <NavigationMenu.Link href="#">Handbook Link</NavigationMenu.Link>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <NavigationMenu.Portal>
      <NavigationMenu.Positioner data-testid="positioner">
        <NavigationMenu.Popup>
          <NavigationMenu.Viewport />
        </NavigationMenu.Popup>
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
{:else if scenario === 'rapid-hover-sizing'}
  <NavigationMenu.Root>
    {@html `<style>${rapidHoverAnimationStyles}</style>`}
    <NavigationMenu.List style="display: flex;">
      <NavigationMenu.Item value="product">
        <NavigationMenu.Trigger>Product</NavigationMenu.Trigger>
        <NavigationMenu.Content>
          <div>
            <button type="button" onclick={() => (isProductExpanded = true)}>
              Expand Product
            </button>
            {#if isProductExpanded}
              <div style="width: 760px; height: 460px;">Expanded product panel</div>
            {:else}
              <div style="width: 700px; height: 420px;">Product panel</div>
            {/if}
          </div>
        </NavigationMenu.Content>
      </NavigationMenu.Item>

      <NavigationMenu.Item value="solutions">
        <NavigationMenu.Trigger>Solutions</NavigationMenu.Trigger>
        <NavigationMenu.Content>
          <div style="width: 500px; height: 320px;">Solutions panel</div>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <NavigationMenu.Portal>
      <NavigationMenu.Positioner>
        <NavigationMenu.Popup data-testid="popup-root" class="test-navigation-menu-popup">
          <NavigationMenu.Viewport />
        </NavigationMenu.Popup>
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
{:else if scenario === 'active-item-drops-trigger'}
  <NavigationMenu.Root
    value={activeDropValue}
    onValueChange={(next) => {
      activeDropValue = next;
    }}
  >
    <NavigationMenu.List data-testid="list">
      {#if aIsActive}
        <NavigationMenu.Item value="a">
          <a href="#a">A active</a>
        </NavigationMenu.Item>
      {:else}
        <NavigationMenu.Item value="a">
          <NavigationMenu.Trigger>A</NavigationMenu.Trigger>
          <NavigationMenu.Content>
            <NavigationMenu.Link href="#a">A link</NavigationMenu.Link>
          </NavigationMenu.Content>
        </NavigationMenu.Item>
      {/if}
      <NavigationMenu.Item value="b">
        <NavigationMenu.Trigger>B</NavigationMenu.Trigger>
        <NavigationMenu.Content>
          <NavigationMenu.Link href="#b">B link</NavigationMenu.Link>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <NavigationMenu.Portal>
      <NavigationMenu.Positioner>
        <NavigationMenu.Popup>
          <NavigationMenu.Viewport />
        </NavigationMenu.Popup>
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
{:else if scenario === 'sweep-without-opening'}
  <NavigationMenu.Root>
    <NavigationMenu.List data-testid="list">
      <NavigationMenu.Item value="a">
        <NavigationMenu.Trigger>A</NavigationMenu.Trigger>
        <NavigationMenu.Content>
          <NavigationMenu.Link href="#a">A link</NavigationMenu.Link>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
      <NavigationMenu.Item value="b">
        <NavigationMenu.Trigger>B</NavigationMenu.Trigger>
        <NavigationMenu.Content>
          <NavigationMenu.Link href="#b">B link</NavigationMenu.Link>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <NavigationMenu.Portal keepMounted>
      <NavigationMenu.Positioner>
        <NavigationMenu.Popup>
          <NavigationMenu.Viewport />
        </NavigationMenu.Popup>
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
{/if}
