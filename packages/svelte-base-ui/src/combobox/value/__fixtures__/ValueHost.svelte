<script lang="ts">
  import { Combobox } from '../../index.js';

  let {
    mode = 'default',
    defaultValue,
    items,
    multiple = false,
    itemToStringLabel,
    placeholder,
  }: Record<string, any> = $props();

  // For 'update-items' scenario
  const aObj = $state({ value: 'a', label: 'a' });
  const bObj = { value: 'b', label: 'b' };
  let cObj: { value: 'c'; label: string } | null = null;
  let dynValue = $state<any>(aObj);
  let dynItems = $state<any[]>([aObj, bObj]);

  function updateItems() {
    aObj.label = 'a new';
    cObj = { value: 'c', label: 'c' };
    dynItems = [aObj, bObj, cObj];
  }

  // For 'controlled-buttons' scenario
  const fontItems = [
    { value: 'sans', label: 'Sans-serif' },
    { value: 'serif', label: 'Serif' },
    { value: 'mono', label: 'Monospace' },
  ];
  let controlledVal = $state<any>(fontItems[0]);

  // Rich snippet labels
  const richSingle = { value: 'test', label: formattedLabel };
  const richItems = [
    { value: 'bold', label: boldLabel },
    { value: 'italic', label: italicLabel },
  ];
</script>

{#snippet formattedLabel()}
  <span data-testid="label-node">Formatted Label</span>
{/snippet}

{#snippet boldLabel()}
  <strong>Bold Text</strong>
{/snippet}

{#snippet italicLabel()}
  <em>Italic Text</em>
{/snippet}

{#snippet placeholderSnippet()}
  <span data-testid="placeholder">Select an option</span>
{/snippet}

{#if mode === 'fn-child'}
  <Combobox.Root {defaultValue}>
    <Combobox.Value>
      {#snippet children(val)}
        <div data-testid="value">{val === null ? 'null' : String(val)}</div>
      {/snippet}
    </Combobox.Value>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="a">a</Combobox.Item>
            <Combobox.Item value="b">b</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'fn-complex'}
  <Combobox.Root {defaultValue}>
    <Combobox.Value>
      {#snippet children(val)}
        <div data-testid="value">{val ? `${val.name} (${val.id})` : 'No value'}</div>
      {/snippet}
    </Combobox.Value>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value={defaultValue}>Test Item</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'static-child'}
  <Combobox.Root defaultValue="test-value">
    <Combobox.Value>Custom Display Text</Combobox.Value>
  </Combobox.Root>
{:else if mode === 'complex-static-child'}
  <Combobox.Root defaultValue="test">
    <Combobox.Value>
      <span data-testid="complex">
        <strong>Bold</strong> and <em>italic</em> text
      </span>
    </Combobox.Value>
  </Combobox.Root>
{:else if mode === 'snippet-label-object'}
  <Combobox.Root defaultValue={richSingle}>
    <Combobox.Trigger data-testid="value">
      <Combobox.Value />
    </Combobox.Trigger>
  </Combobox.Root>
{:else if mode === 'snippet-label-items'}
  <Combobox.Root defaultValue={richItems[0]} items={richItems}>
    <Combobox.Trigger data-testid="value">
      <Combobox.Value />
    </Combobox.Trigger>
  </Combobox.Root>
{:else if mode === 'snippet-label-multiple'}
  <Combobox.Root defaultValue={richItems} items={richItems} multiple>
    <Combobox.Trigger>
      <span data-testid="value">
        <Combobox.Value />
      </span>
    </Combobox.Trigger>
  </Combobox.Root>
{:else if mode === 'controlled-buttons'}
  <div>
    <button onclick={() => (controlledVal = fontItems[1])}>serif</button>
    <button onclick={() => (controlledVal = fontItems[2])}>mono</button>
    <button onclick={() => (controlledVal = null)}>clear</button>
    <Combobox.Root bind:value={controlledVal} items={fontItems}>
      <Combobox.Trigger data-testid="value">
        <Combobox.Value />
      </Combobox.Trigger>
    </Combobox.Root>
  </div>
{:else if mode === 'update-items'}
  <div>
    <button onclick={updateItems}>update</button>
    <button onclick={() => cObj && (dynValue = cObj)}>select c</button>
    <Combobox.Root bind:value={dynValue} items={dynItems}>
      <Combobox.Trigger data-testid="value">
        <Combobox.Value />
      </Combobox.Trigger>
    </Combobox.Root>
  </div>
{:else if mode === 'input-inside-popup'}
  <Combobox.Root {items}>
    <Combobox.Trigger data-testid="value">
      <Combobox.Value />
    </Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup aria-label="Select country">
          <div>
            <Combobox.Input placeholder="e.g. United Kingdom" />
          </div>
          <Combobox.Empty>No countries found.</Combobox.Empty>
          <Combobox.List>
            <Combobox.Item value={items[0]}>Select country</Combobox.Item>
            <Combobox.Item value={items[1]}>United Kingdom</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'placeholder-static-child'}
  <Combobox.Root>
    <Combobox.Trigger data-testid="value">
      <Combobox.Value placeholder="Select an option">Custom Text</Combobox.Value>
    </Combobox.Trigger>
  </Combobox.Root>
{:else if mode === 'placeholder-fn-child'}
  <Combobox.Root>
    <Combobox.Trigger data-testid="value">
      <Combobox.Value placeholder="Select an option">
        {#snippet children(val)}
          {val || 'Function fallback'}
        {/snippet}
      </Combobox.Value>
    </Combobox.Trigger>
  </Combobox.Root>
{:else if mode === 'placeholder-snippet'}
  <Combobox.Root>
    <Combobox.Trigger>
      <Combobox.Value placeholder={placeholderSnippet} />
    </Combobox.Trigger>
  </Combobox.Root>
{:else}
  <Combobox.Root {defaultValue} {items} {multiple} {itemToStringLabel}>
    <Combobox.Trigger data-testid="value">
      <Combobox.Value {placeholder} />
    </Combobox.Trigger>
  </Combobox.Root>
{/if}
