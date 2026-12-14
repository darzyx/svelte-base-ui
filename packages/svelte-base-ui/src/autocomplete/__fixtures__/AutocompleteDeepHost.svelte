<script lang="ts">
  import { Autocomplete } from '../index.js';

  let {
    defaultValue = '',
    mode = 'list',
    readOnly = false,
    onValueChange,
  }: {
    defaultValue?: string;
    mode?: 'list' | 'both' | 'inline' | 'none';
    readOnly?: boolean;
    onValueChange?: (val: string, details: any) => void;
  } = $props();

  const items = ['Apple', 'Apricot', 'Banana', 'Cherry'];
</script>

<button type="button" data-testid="ac-outside">Outside</button>
<Autocomplete.Root {items} {defaultValue} {mode} {readOnly} {onValueChange}>
  <Autocomplete.Input data-testid="ac-input" />
  <Autocomplete.Clear data-testid="ac-clear">Clear</Autocomplete.Clear>
  <Autocomplete.Portal>
    <Autocomplete.Positioner>
      <Autocomplete.Popup data-testid="ac-popup">
        <Autocomplete.Empty data-testid="ac-empty">No suggestions</Autocomplete.Empty>
        <Autocomplete.List data-testid="ac-list">
          {#snippet item(entry)}
            <Autocomplete.Item value={entry} data-testid={`ac-item-${entry}`}>
              {entry}
            </Autocomplete.Item>
          {/snippet}
        </Autocomplete.List>
      </Autocomplete.Popup>
    </Autocomplete.Positioner>
  </Autocomplete.Portal>
</Autocomplete.Root>
