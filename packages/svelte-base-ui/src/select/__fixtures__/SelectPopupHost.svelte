<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { Select } from '../index.js';
  import { Toolbar } from '../../toolbar/index.js';

  let {
    mode = 'outside-positioner',
    onToolbarKeyDown = undefined,
    onPopupRef = undefined,
  }: {
    mode?:
      | 'outside-positioner'
      | 'toolbar'
      | 'boundary-item'
      | 'aria-no-list'
      | 'aria-with-list'
      | 'restore-transforms'
      | 'closed-scroll';
    onToolbarKeyDown?: ((event: KeyboardEvent) => void) | undefined;
    onPopupRef?: ((el: HTMLElement | null) => void) | undefined;
  } = $props();

  const transformAttach: Attachment<HTMLElement> = (node) => {
    node.style.setProperty('transform', 'translateX(10px)');
    node.style.setProperty('scale', '0.8');
    node.style.setProperty('translate', '1px 2px');
    onPopupRef?.(node);
    return () => {
      onPopupRef?.(null);
    };
  };

  const closedListAttach: Attachment<HTMLElement> = (node) => {
    Object.defineProperty(node, 'scrollTop', { value: 100, configurable: true });
    Object.defineProperty(node, 'scrollHeight', { value: 400, configurable: true });
    Object.defineProperty(node, 'clientHeight', { value: 200, configurable: true });
  };
</script>

{#if mode === 'outside-positioner'}
  <Select.Root bind:open={() => true, () => {}}>
    <Select.Popup />
  </Select.Root>
{:else if mode === 'toolbar'}
  <Toolbar.Root onkeydown={onToolbarKeyDown}>
    <Select.Root defaultValue="a">
      <Toolbar.Button>
        {#snippet render(props)}
          <Select.Trigger {...props} data-testid="trigger">
            <Select.Value />
          </Select.Trigger>
        {/snippet}
      </Toolbar.Button>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Root>
    <Toolbar.Button data-testid="next">Next</Toolbar.Button>
  </Toolbar.Root>
{:else if mode === 'boundary-item'}
  <Select.Root defaultValue="a">
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <button type="button">Select all</button>
          <Select.List>
            <Select.Item value="a">a</Select.Item>
            <Select.Item value="b">b</Select.Item>
            <Select.Item value="c">c</Select.Item>
          </Select.List>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'aria-no-list'}
  <Select.Root multiple>
    <Select.Trigger>Trigger</Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup data-testid="popup">Popup</Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'aria-with-list'}
  <Select.Root multiple>
    <Select.Trigger>Trigger</Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup data-testid="popup">
          <Select.List data-testid="list">
            <Select.Item value="1">Item 1</Select.Item>
            <Select.Item value="2">Item 2</Select.Item>
          </Select.List>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'restore-transforms'}
  <Select.Root bind:open={() => true, () => {}}>
    <Select.Trigger>Trigger</Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#snippet render(props)}
            <div {@attach transformAttach} {...props}>
              <Select.Item value="1">
                <Select.ItemText>Item 1</Select.ItemText>
              </Select.Item>
            </div>
          {/snippet}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'closed-scroll'}
  <Select.Root defaultValue="a">
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Positioner data-testid="positioner">
      <Select.Popup>
        <Select.ScrollUpArrow keepMounted data-testid="up-arrow" />
        <Select.List data-testid="list">
          {#snippet render(props)}
            <div {@attach closedListAttach} {...props}>
              <Select.Item value="a">a</Select.Item>
              <Select.Item value="b">b</Select.Item>
            </div>
          {/snippet}
        </Select.List>
      </Select.Popup>
    </Select.Positioner>
  </Select.Root>
{/if}
