<script lang="ts">
  import { Select } from '../index.js';

  let {
    mode = 'basic-3',
    onValueChange = undefined,
    onItemClick = undefined,
  }: {
    mode?:
      | 'null-multiple'
      | 'grouped-reorder'
      | 'inline-positioner'
      | 'basic-3'
      | 'basic-2'
      | 'disabled-second'
      | 'root-disabled'
      | 'click-once'
      | 'unhighlighted-mouse'
      | 'hover-and-click'
      | 'typeahead-space-click'
      | 'quick-click-after-delay'
      | 'quick-placeholder'
      | 'quick-aligned-selected'
      | 'quick-drag-click'
      | 'quick-drag-disabled-click'
      | 'quick-drag-disabled-value'
      | 'quick-touch-mouseup'
      | 'quick-drag-accumulate'
      | 'quick-drag-no-hover'
      | 'quick-small-move'
      | 'quick-opening-click'
      | 'style-highlighted'
      | 'style-selected';
    onValueChange?: ((value: any, details: any) => void) | undefined;
    onItemClick?: ((event: any) => void) | undefined;
  } = $props();

  let groupItems = $state(['b', 'c']);
  let reversed = $state(false);
  const ordered = $derived(reversed ? [...groupItems].reverse() : groupItems);

  const fonts = [
    { label: 'Sans-serif', value: 'sans' },
    { label: 'Serif', value: 'serif' },
    { label: 'Monospace', value: 'mono' },
    { label: 'Cursive', value: 'cursive' },
  ];
</script>

{#if mode === 'null-multiple'}
  <Select.Root multiple value={null} {onValueChange}>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="one">one</Select.Item>
          <Select.Item value="two">two</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'grouped-reorder'}
  <div>
    <Select.Root bind:open={() => true, () => {}} defaultValue="b">
      <Select.Trigger>
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Group>
              <Select.GroupLabel>Group one</Select.GroupLabel>
              {#each ordered as itemValue (itemValue)}
                <Select.Item value={itemValue}>
                  <Select.ItemText>{itemValue}</Select.ItemText>
                </Select.Item>
              {/each}
            </Select.Group>
            <Select.Group>
              <Select.GroupLabel>Group two</Select.GroupLabel>
              <Select.Item value="z">
                <Select.ItemText>z</Select.ItemText>
              </Select.Item>
            </Select.Group>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <button data-testid="prepend" onclick={() => (groupItems = ['a', ...groupItems])}>
      Prepend
    </button>
    <button data-testid="reverse" onclick={() => (reversed = !reversed)}>
      Reverse
    </button>
  </div>
{:else if mode === 'inline-positioner'}
  <Select.Root>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Positioner data-testid="positioner">
      <Select.Item value="one">one</Select.Item>
    </Select.Positioner>
  </Select.Root>
{:else if mode === 'basic-3'}
  <Select.Root>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="one">one</Select.Item>
          <Select.Item value="two">two</Select.Item>
          <Select.Item value="three">three</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'basic-2'}
  <Select.Root>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="one">one</Select.Item>
          <Select.Item value="two">two</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'disabled-second'}
  <Select.Root {onValueChange}>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="one">one</Select.Item>
          <Select.Item value="two" disabled>two</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'root-disabled'}
  <Select.Root open disabled>
    <Select.Trigger>
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="one" onclick={onItemClick}>one</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'click-once'}
  <Select.Root>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="one" onclick={onItemClick}>one</Select.Item>
          <Select.Item value="two">two</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'unhighlighted-mouse'}
  <Select.Root defaultOpen highlightItemOnHover={false}>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="one">one</Select.Item>
          <Select.Item value="two">two</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'hover-and-click'}
  <Select.Root {onValueChange}>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="one">one</Select.Item>
          <Select.Item value="two">two</Select.Item>
          <Select.Item value="three">three</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'typeahead-space-click'}
  <Select.Root defaultOpen>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="one">Item One</Select.Item>
          <Select.Item value="two">Item Two</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'quick-click-after-delay'}
  <Select.Root>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner alignItemWithTrigger={false}>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b" onclick={onItemClick}>b</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'quick-placeholder'}
  <Select.Root items={fonts}>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" placeholder="Select font" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#each fonts as { label, value } (value)}
            <Select.Item {value}>{label}</Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'quick-aligned-selected'}
  <Select.Root defaultValue="one">
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner alignItemWithTrigger>
        <Select.Popup>
          <Select.Item value="one">one</Select.Item>
          <Select.Item value="two">two</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'quick-drag-click'}
  <Select.Root>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" placeholder="Select font" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="one" onclick={onItemClick}>one</Select.Item>
          <Select.Item value="two">two</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'quick-drag-disabled-click'}
  <Select.Root>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" placeholder="Select font" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="one" disabled onclick={onItemClick}>one</Select.Item>
          <Select.Item value="two">two</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'quick-drag-disabled-value'}
  <Select.Root {onValueChange}>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" placeholder="Select font" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="one" disabled>one</Select.Item>
          <Select.Item value="two">two</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'quick-touch-mouseup'}
  <Select.Root {onValueChange}>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" placeholder="Select font" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="one">one</Select.Item>
          <Select.Item value="two">two</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'quick-drag-accumulate'}
  <Select.Root defaultValue="one">
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner alignItemWithTrigger>
        <Select.Popup>
          <Select.Item value="one">one</Select.Item>
          <Select.Item value="two">two</Select.Item>
          <Select.Item value="three">three</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'quick-drag-no-hover'}
  <Select.Root highlightItemOnHover={false}>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" placeholder="Select font" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="one">one</Select.Item>
          <Select.Item value="two">two</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'quick-small-move'}
  <Select.Root defaultValue="one">
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner alignItemWithTrigger>
        <Select.Popup>
          <Select.Item value="one">one</Select.Item>
          <Select.Item value="two">two</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'quick-opening-click'}
  <Select.Root highlightItemOnHover={false}>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" placeholder="Select font" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner alignItemWithTrigger>
        <Select.Popup>
          <Select.Item value="one">one</Select.Item>
          <Select.Item value="two">two</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'style-highlighted'}
  <Select.Root defaultValue="a">
    <Select.Trigger data-testid="trigger" />
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'style-selected'}
  <Select.Root>
    <Select.Trigger data-testid="trigger" />
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{/if}
