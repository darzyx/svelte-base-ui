<script lang="ts">
  import { Combobox } from '../../index.js';
  import { Autocomplete } from '../../../autocomplete/index.js';

  let {
    mode = 'basic',
    multiple = false,
    readOnly = false,
    disabled = false,
    grid = false,
    onValueChange,
  }: Record<string, any> = $props();
</script>

{#if mode === 'autocomplete'}
  <Autocomplete.Root {readOnly} defaultOpen>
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
{:else if mode === 'grid'}
  <Combobox.Root {readOnly} defaultOpen grid>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Row>
              <Combobox.Item value="a">a</Combobox.Item>
            </Combobox.Row>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else}
  <Combobox.Root {multiple} {readOnly} {disabled} {grid} defaultOpen {onValueChange}>
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="a">a</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{/if}
