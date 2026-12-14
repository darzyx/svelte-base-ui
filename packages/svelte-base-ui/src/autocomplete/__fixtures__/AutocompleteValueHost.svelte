<script lang="ts">
  import { Autocomplete } from '../index.js';

  let {
    scenario = 'snippet-default',
  }: {
    scenario?: 'snippet-default' | 'snippet-empty' | 'static-text' | 'static-complex';
  } = $props();
</script>

{#if scenario === 'snippet-default'}
  <Autocomplete.Root defaultValue="hel">
    <Autocomplete.Trigger>
      <Autocomplete.Value>
        {#snippet children(val)}
          <div data-testid="value">{val}</div>
        {/snippet}
      </Autocomplete.Value>
    </Autocomplete.Trigger>
    <Autocomplete.Portal>
      <Autocomplete.Positioner>
        <Autocomplete.Popup>
          <Autocomplete.List>
            <Autocomplete.Item value="hello">hello</Autocomplete.Item>
            <Autocomplete.Item value="help">help</Autocomplete.Item>
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{:else if scenario === 'snippet-empty'}
  <Autocomplete.Root>
    <Autocomplete.Value>
      {#snippet children(val)}
        <div data-testid="value">{val === '' ? 'empty' : String(val)}</div>
      {/snippet}
    </Autocomplete.Value>
    <Autocomplete.Portal>
      <Autocomplete.Positioner>
        <Autocomplete.Popup>
          <Autocomplete.List>
            <Autocomplete.Item value="a">a</Autocomplete.Item>
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{:else if scenario === 'static-text'}
  <Autocomplete.Root defaultValue="test-value">
    <Autocomplete.Value>Custom Display Text</Autocomplete.Value>
    <Autocomplete.Portal>
      <Autocomplete.Positioner>
        <Autocomplete.Popup>
          <Autocomplete.List>
            <Autocomplete.Item value="test-value">Test</Autocomplete.Item>
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{:else if scenario === 'static-complex'}
  <Autocomplete.Root defaultValue="test">
    <Autocomplete.Value>
      <span data-testid="complex">
        <strong>Bold</strong> and <em>italic</em> text
      </span>
    </Autocomplete.Value>
    <Autocomplete.Portal>
      <Autocomplete.Positioner>
        <Autocomplete.Popup>
          <Autocomplete.List>
            <Autocomplete.Item value="test">Test</Autocomplete.Item>
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{/if}
