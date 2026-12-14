<script lang="ts">
  import { Combobox } from '../../index.js';
  import { Field } from '../../../field/index.js';

  let {
    mode = 'basic',
    readOnly = false,
    onChipsMouseDown,
    onChipMouseDown,
    onChipContextMenu,
  }: Record<string, any> = $props();
</script>

{#if mode === 'empty'}
  <Combobox.Root multiple>
    <Combobox.Chips data-testid="chips" />
  </Combobox.Root>
{:else if mode === 'one-chip'}
  <Combobox.Root multiple defaultValue={['apple']}>
    <Combobox.Chips data-testid="chips">
      <Combobox.Chip data-testid="chip">apple</Combobox.Chip>
      <Combobox.Input data-testid="input" />
    </Combobox.Chips>
  </Combobox.Root>
{:else if mode === 'with-portal'}
  <Combobox.Root items={['apple', 'banana']} multiple {readOnly} defaultValue={['apple']}>
    <Combobox.Chips data-testid="chips" onmousedown={onChipsMouseDown}>
      <Combobox.Chip
        data-testid="chip"
        onmousedown={onChipMouseDown}
        oncontextmenu={onChipContextMenu}
      >
        apple
      </Combobox.Chip>
      <Combobox.Input data-testid="input" />
    </Combobox.Chips>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="apple">apple</Combobox.Item>
            <Combobox.Item value="banana">banana</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'chip-remove'}
  <Combobox.Root items={['apple', 'banana']} multiple defaultValue={['apple']}>
    <Combobox.Chips>
      <Combobox.Chip>
        apple
        <Combobox.ChipRemove data-testid="remove" />
      </Combobox.Chip>
      <Combobox.Input />
    </Combobox.Chips>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="apple">apple</Combobox.Item>
            <Combobox.Item value="banana">banana</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'field-disabled'}
  <Field.Root disabled>
    <Combobox.Root items={['apple', 'banana']} multiple defaultValue={['apple']}>
      <Combobox.Chips data-testid="chips">
        <Combobox.Chip>apple</Combobox.Chip>
        <Combobox.Input data-testid="input" />
      </Combobox.Chips>
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              <Combobox.Item value="apple">apple</Combobox.Item>
              <Combobox.Item value="banana">banana</Combobox.Item>
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </Field.Root>
{:else if mode === 'popup-input'}
  <Combobox.Root items={['apple', 'banana']} multiple defaultValue={['apple']}>
    <Combobox.Chips data-testid="chips">
      <Combobox.Chip>apple</Combobox.Chip>
    </Combobox.Chips>
    <Combobox.Trigger>Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input data-testid="input" />
          <Combobox.List>
            {#snippet item(entry: string)}
              <Combobox.Item value={entry}>{entry}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'clear-highlight-on-open'}
  <Combobox.Root multiple defaultValue={['apple']}>
    <Combobox.Chips>
      <Combobox.Chip data-testid="chip">apple</Combobox.Chip>
      <Combobox.Input data-testid="input" />
    </Combobox.Chips>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="banana">banana</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{/if}
