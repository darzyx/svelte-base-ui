<script lang="ts">
  import { Select } from '../index.js';

  let {
    mode = 'children-fn',
    onChildren = undefined,
  }: {
    mode?:
      | 'children-fn'
      | 'children-string'
      | 'items-obj-static'
      | 'items-obj-dynamic'
      | 'items-obj-fallback'
      | 'items-obj-snippet'
      | 'items-obj-null'
      | 'items-arr-static'
      | 'items-arr-dynamic'
      | 'items-arr-fallback'
      | 'items-arr-snippet'
      | 'items-arr-update'
      | 'item-to-string-label'
      | 'item-label-value-fallback'
      | 'children-over-obj'
      | 'children-fn-over-arr'
      | 'changes-text'
      | 'multi-obj'
      | 'multi-arr'
      | 'multi-snippet'
      | 'multi-raw'
      | 'multi-single'
      | 'multi-empty'
      | 'multi-children-fn'
      | 'multi-children-over-items'
      | 'multi-default-empty'
      | 'placeholder-no-value'
      | 'placeholder-null-value'
      | 'placeholder-selected'
      | 'placeholder-children-string'
      | 'placeholder-children-fn'
      | 'placeholder-null-item-label'
      | 'placeholder-null-item-no-label'
      | 'placeholder-obj-no-null'
      | 'placeholder-obj-with-null'
      | 'placeholder-snippet';
    onChildren?: ((value: any) => void) | undefined;
  } = $props();

  let dynamicVal = $state<string | null>('sans');
  let changesVal = $state<string | null>(null);
  let updateVal = $state<string | null>('a');
  let dynamicItems = $state([
    { value: 'a', label: 'a' },
    { value: 'b', label: 'b' },
  ]);

  const objItems = {
    sans: 'Sans-serif',
    serif: 'Serif',
    mono: 'Monospace',
  };

  const arrItems = [
    { value: 'sans', label: 'Sans-serif' },
    { value: 'serif', label: 'Serif' },
    { value: 'mono', label: 'Monospace' },
  ];

  const countryItems = [
    { country: 'United States', code: 'US' },
    { country: 'Canada', code: 'CA' },
  ];

  const labelValItems = [
    { label: 'United States', value: 'US' },
    { label: 'Canada', value: 'CA' },
  ];

  function recordAndReturn(val: any, out: string) {
    onChildren?.(val);
    return out;
  }
</script>

{#snippet sansSpan()}<span>Sans-serif</span>{/snippet}
{#snippet serifSpan()}<span>Serif</span>{/snippet}
{#snippet boldStrong()}<strong>Bold Text</strong>{/snippet}
{#snippet italicEm()}<em>Italic Text</em>{/snippet}
{#snippet placeholderSpan()}<span data-testid="placeholder">Select an option</span>{/snippet}

{#if mode === 'children-fn'}
  <Select.Root value="1">
    <Select.Trigger>
      <Select.Value>
        {#snippet children(value)}
          {recordAndReturn(value, String(value))}
        {/snippet}
      </Select.Value>
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="1">one</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'children-string'}
  <Select.Root value="1">
    <Select.Value>one</Select.Value>
  </Select.Root>
{:else if mode === 'items-obj-static'}
  <Select.Root value="sans" items={objItems}>
    <Select.Trigger>
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="sans">Sans-serif</Select.Item>
          <Select.Item value="serif">Serif</Select.Item>
          <Select.Item value="mono">Monospace</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'items-obj-dynamic'}
  <div>
    <button onclick={() => (dynamicVal = 'serif')}>serif</button>
    <button onclick={() => (dynamicVal = 'mono')}>mono</button>
    <Select.Root bind:value={dynamicVal} items={objItems}>
      <Select.Trigger>
        <Select.Value data-testid="value" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="sans">Sans-serif</Select.Item>
            <Select.Item value="serif">Serif</Select.Item>
            <Select.Item value="mono">Monospace</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'items-obj-fallback'}
  <Select.Root value="unknown" items={{ sans: 'Sans-serif', serif: 'Serif' }}>
    <Select.Value data-testid="value" />
  </Select.Root>
{:else if mode === 'items-obj-snippet'}
  <Select.Root value="sans" items={{ sans: sansSpan, serif: serifSpan }}>
    <Select.Value data-testid="value" />
  </Select.Root>
{:else if mode === 'items-obj-null'}
  <Select.Root value={null} items={{ sans: 'Sans-serif', serif: 'Serif', null: 'Null' }}>
    <Select.Value data-testid="value" />
  </Select.Root>
{:else if mode === 'items-arr-static'}
  <Select.Root value="serif" items={arrItems}>
    <Select.Trigger>
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="sans">Sans-serif</Select.Item>
          <Select.Item value="serif">Serif</Select.Item>
          <Select.Item value="mono">Monospace</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'items-arr-dynamic'}
  <div>
    <button onclick={() => (dynamicVal = 'serif')}>serif</button>
    <button onclick={() => (dynamicVal = 'mono')}>mono</button>
    <Select.Root bind:value={dynamicVal} items={arrItems}>
      <Select.Trigger>
        <Select.Value data-testid="value" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="sans">Sans-serif</Select.Item>
            <Select.Item value="serif">Serif</Select.Item>
            <Select.Item value="mono">Monospace</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'items-arr-fallback'}
  <Select.Root
    value="unknown"
    items={[
      { value: 'sans', label: 'Sans-serif' },
      { value: 'serif', label: 'Serif' },
    ]}
  >
    <Select.Value data-testid="value" />
  </Select.Root>
{:else if mode === 'items-arr-snippet'}
  <Select.Root
    value="bold"
    items={[
      { value: 'bold', label: boldStrong },
      { value: 'italic', label: italicEm },
    ]}
  >
    <Select.Value data-testid="value" />
  </Select.Root>
{:else if mode === 'items-arr-update'}
  <div>
    <button
      onclick={() => {
        dynamicItems = [
          { value: 'a', label: 'a new' },
          { value: 'b', label: 'b new' },
          { value: 'c', label: 'c' },
        ];
      }}
    >
      update
    </button>
    <button onclick={() => (updateVal = 'c')}>select c</button>
    <Select.Root bind:value={updateVal} items={dynamicItems}>
      <Select.Trigger>
        <Select.Value data-testid="value" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            {#each dynamicItems as item (item.value)}
              <Select.Item value={item.value}>{item.label}</Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'item-to-string-label'}
  <Select.Root
    value={countryItems[1]}
    itemToStringLabel={(i: any) => i.country}
    itemToStringValue={(i: any) => i.code}
  >
    <Select.Trigger>
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#each countryItems as it (it.code)}
            <Select.Item value={it}>{it.country}</Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'item-label-value-fallback'}
  <Select.Root name="country" value={labelValItems[1]}>
    <Select.Trigger>
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#each labelValItems as it (it.value)}
            <Select.Item value={it}>{it.label}</Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'children-over-obj'}
  <Select.Root value="sans" items={{ sans: 'Sans-serif', serif: 'Serif' }}>
    <Select.Value data-testid="value">Custom Text</Select.Value>
  </Select.Root>
{:else if mode === 'children-fn-over-arr'}
  <Select.Root
    value="sans"
    items={[
      { value: 'sans', label: 'Sans-serif' },
      { value: 'serif', label: 'Serif' },
    ]}
  >
    <Select.Value data-testid="value">
      {#snippet children(value)}Custom: {value}{/snippet}
    </Select.Value>
  </Select.Root>
{:else if mode === 'changes-text'}
  <div>
    <button onclick={() => (changesVal = '1')}>1</button>
    <button onclick={() => (changesVal = '2')}>2</button>
    <button onclick={() => (changesVal = null)}>null</button>
    <Select.Root bind:value={changesVal}>
      <Select.Trigger>
        <Select.Value data-testid="value">
          {#snippet children(val)}{val ?? 'initial'}{/snippet}
        </Select.Value>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="1">1</Select.Item>
            <Select.Item value="2">2</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'multi-obj'}
  <Select.Root value={['sans', 'serif']} items={objItems} multiple>
    <Select.Trigger>
      <span data-testid="value">
        <Select.Value />
      </span>
    </Select.Trigger>
  </Select.Root>
{:else if mode === 'multi-arr'}
  <Select.Root
    value={['serif', 'mono']}
    items={[
      { value: 'serif', label: 'Serif' },
      { value: 'mono', label: 'Monospace' },
    ]}
    multiple
  >
    <Select.Trigger>
      <span data-testid="value">
        <Select.Value />
      </span>
    </Select.Trigger>
  </Select.Root>
{:else if mode === 'multi-snippet'}
  <Select.Root
    value={['bold', 'italic']}
    items={[
      { value: 'bold', label: boldStrong },
      { value: 'italic', label: italicEm },
    ]}
    multiple
  >
    <Select.Trigger>
      <span data-testid="value">
        <Select.Value />
      </span>
    </Select.Trigger>
  </Select.Root>
{:else if mode === 'multi-raw'}
  <Select.Root value={['serif', 'mono']} multiple>
    <Select.Trigger>
      <span data-testid="value">
        <Select.Value />
      </span>
    </Select.Trigger>
  </Select.Root>
{:else if mode === 'multi-single'}
  <Select.Root value={['sans']} multiple>
    <Select.Value data-testid="value" />
  </Select.Root>
{:else if mode === 'multi-empty'}
  <Select.Root value={[]} multiple>
    <Select.Value data-testid="value" />
  </Select.Root>
{:else if mode === 'multi-children-fn'}
  <Select.Root value={['sans', 'serif']} items={{ sans: 'Sans-serif', serif: 'Serif' }} multiple>
    <Select.Value>
      {#snippet children(values)}
        {recordAndReturn(
          values,
          `Selected: ${Array.isArray(values) ? values.join(' + ') : values}`,
        )}
      {/snippet}
    </Select.Value>
  </Select.Root>
{:else if mode === 'multi-children-over-items'}
  <Select.Root value={['sans', 'serif']} items={{ sans: 'Sans-serif', serif: 'Serif' }} multiple>
    <Select.Value data-testid="value">Custom Multiple Text</Select.Value>
  </Select.Root>
{:else if mode === 'multi-default-empty'}
  <Select.Root multiple>
    <Select.Value>
      {#snippet children(values)}{recordAndReturn(values, '')}{/snippet}
    </Select.Value>
  </Select.Root>
{:else if mode === 'placeholder-no-value'}
  <Select.Root>
    <Select.Value data-testid="value" placeholder="Select an option" />
  </Select.Root>
{:else if mode === 'placeholder-null-value'}
  <Select.Root value={null}>
    <Select.Value data-testid="value" placeholder="Select an option" />
  </Select.Root>
{:else if mode === 'placeholder-selected'}
  <Select.Root value="option1">
    <Select.Value data-testid="value" placeholder="Select an option" />
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="option1">Option 1</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'placeholder-children-string'}
  <Select.Root>
    <Select.Value data-testid="value" placeholder="Select an option">Custom Text</Select.Value>
  </Select.Root>
{:else if mode === 'placeholder-children-fn'}
  <Select.Root>
    <Select.Value data-testid="value" placeholder="Select an option">
      {#snippet children(value)}{value || 'Function fallback'}{/snippet}
    </Select.Value>
  </Select.Root>
{:else if mode === 'placeholder-null-item-label'}
  <Select.Root
    items={[
      { value: null, label: 'None' },
      { value: 'option1', label: 'Option 1' },
    ]}
  >
    <Select.Value data-testid="value" placeholder="Select an option" />
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value={null}>None</Select.Item>
          <Select.Item value="option1">Option 1</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'placeholder-null-item-no-label'}
  <Select.Root
    items={[
      { value: null, label: null },
      { value: 'option1', label: 'Option 1' },
    ]}
  >
    <Select.Value data-testid="value" placeholder="Select an option" />
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value={null}>None</Select.Item>
          <Select.Item value="option1">Option 1</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'placeholder-obj-no-null'}
  <Select.Root items={{ option1: 'Option 1', option2: 'Option 2' }}>
    <Select.Value data-testid="value" placeholder="Select an option" />
  </Select.Root>
{:else if mode === 'placeholder-obj-with-null'}
  <Select.Root items={{ null: 'None', option1: 'Option 1' }}>
    <Select.Value data-testid="value" placeholder="Select an option" />
  </Select.Root>
{:else if mode === 'placeholder-snippet'}
  <Select.Root>
    <Select.Value data-testid="value" placeholder={placeholderSpan} />
  </Select.Root>
{/if}
