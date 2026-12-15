<script lang="ts">
  import { DirectionProvider } from '../../direction-provider/index.js';
  import { Combobox } from '../index.js';

  let {
    multiple = false,
    defaultValue,
    autoHighlight = false,
    autoComplete,
    loopFocus = true,
    limit,
    disabled = false,
    readOnly = false,
    direction = 'ltr',
    name = 'fruits',
    inForm = false,
    onValueChange,
  }: {
    multiple?: boolean;
    defaultValue?: any;
    autoHighlight?: boolean;
    autoComplete?: string;
    loopFocus?: boolean;
    limit?: number;
    disabled?: boolean;
    readOnly?: boolean;
    direction?: 'ltr' | 'rtl';
    name?: string;
    inForm?: boolean;
    onValueChange?: (val: any, details: any) => void;
  } = $props();

  const items = ['Apple', 'Apricot', 'Banana', 'Blueberry', 'Cherry'];
  let value = $state<any>(undefined);
</script>

{#snippet widget()}
  <DirectionProvider {direction}>
    <Combobox.Root
      {items}
      {multiple}
      {defaultValue}
      bind:value
      {autoHighlight}
      {autoComplete}
      {loopFocus}
      {limit}
      {disabled}
      {readOnly}
      {name}
      {onValueChange}
    >
      <Combobox.InputGroup data-testid="cb-group">
        {#if multiple}
          <Combobox.Chips data-testid="cb-chips">
            {#each Array.isArray(value ?? defaultValue) ? (value ?? defaultValue) : [] as chip (chip)}
              <Combobox.Chip data-testid={`cb-chip-${chip}`}>
                {chip}
                <Combobox.ChipRemove data-testid={`cb-chip-rm-${chip}`}>×</Combobox.ChipRemove>
              </Combobox.Chip>
            {/each}
          </Combobox.Chips>
        {/if}
        <Combobox.Input data-testid="cb-input" />
        <Combobox.Clear data-testid="cb-clear">Clear</Combobox.Clear>
        <Combobox.Trigger data-testid="cb-trigger">Toggle</Combobox.Trigger>
      </Combobox.InputGroup>
      <Combobox.Status data-testid="cb-status">Ready</Combobox.Status>
      <Combobox.Portal>
        <Combobox.Positioner data-testid="cb-pos">
          <Combobox.Popup data-testid="cb-popup">
            <Combobox.Empty data-testid="cb-empty">No matches</Combobox.Empty>
            <Combobox.List data-testid="cb-list">
              {#snippet item(entry)}
                <Combobox.Item value={entry} data-testid={`cb-opt-${entry}`}>
                  <Combobox.ItemIndicator data-testid={`cb-ind-${entry}`}>✓</Combobox.ItemIndicator>
                  {entry}
                </Combobox.Item>
              {/snippet}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </DirectionProvider>
{/snippet}

{#if inForm}
  <form data-testid="cb-form">
    {@render widget()}
  </form>
{:else}
  {@render widget()}
{/if}
