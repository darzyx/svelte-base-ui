<script lang="ts">
  import { Popover } from '../../index.js';
  import { Toolbar } from '../../../toolbar/index.js';

  let {
    scenario = 'children',
  }: {
    scenario?:
      | 'outside-root'
      | 'outside-positioner'
      | 'children'
      | 'display-none'
      | 'hover-delay-click'
      | 'toolbar-button'
      | 'toolbar-input';
  } = $props();

  let hidden = $state(false);
</script>

{#if scenario === 'outside-root'}
  <Popover.Popup />
{:else if scenario === 'outside-positioner'}
  <Popover.Root open>
    <Popover.Portal>
      <Popover.Popup />
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'children'}
  <Popover.Root open>
    <Popover.Trigger>Trigger</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>Content</Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'display-none'}
  <Popover.Root open>
    <Popover.Trigger>Open</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup data-testid="popup">
          <button
            data-testid="hide-button"
            style={hidden ? 'display: none' : undefined}
            onclick={() => {
              hidden = true;
            }}
          >
            Hide
          </button>
          <input />
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'hover-delay-click'}
  <Popover.Root>
    <Popover.Trigger openOnHover delay={300}>Open</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>
          <Popover.Close>Close</Popover.Close>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'toolbar-button'}
  <Toolbar.Root>
    <Toolbar.Button>First</Toolbar.Button>
    <Popover.Root>
      <Toolbar.Button>
        {#snippet render(toolbarProps)}
          <Popover.Trigger {...toolbarProps}>Open</Popover.Trigger>
        {/snippet}
      </Toolbar.Button>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup>
            <button type="button">Inside</button>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
    <Toolbar.Button>Last</Toolbar.Button>
  </Toolbar.Root>
{:else if scenario === 'toolbar-input'}
  <Toolbar.Root>
    <Toolbar.Button>First</Toolbar.Button>
    <Popover.Root>
      <Toolbar.Button>
        {#snippet render(toolbarProps)}
          <Popover.Trigger {...toolbarProps}>Open</Popover.Trigger>
        {/snippet}
      </Toolbar.Button>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup>
            <input value="ab" />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
    <Toolbar.Button>Last</Toolbar.Button>
  </Toolbar.Root>
{/if}
