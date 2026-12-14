<script lang="ts">
  import { Combobox } from '../../index.js';
  import { Autocomplete } from '../../../autocomplete/index.js';
  import { Field } from '../../../field/index.js';

  let {
    mode = 'basic',
    disabled = false,
    triggerDisabled = false,
    readOnly = false,
    required = false,
    multiple = false,
    defaultValue,
    items,
    keepMounted = false,
    showTrigger = true,
    onOpenChange,
    onValueChange,
    validate,
    nonNative = false,
    withInputOutside = false,
    withInputInside = false,
    withValue = false,
    placeholder,
    side,
  }: Record<string, any> = $props();

  let order = $state(['apple', 'apricot', 'banana']);
  let showBanana = $state(true);
</script>

{#if mode === 'field-disabled'}
  <Field.Root disabled>
    <Combobox.Root>
      <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    </Combobox.Root>
  </Field.Root>
{:else if mode === 'field-validate-combobox'}
  <Field.Root validationMode="onBlur" {validate}>
    <Combobox.Root defaultValue="apple">
      <Combobox.Trigger data-testid="trigger" />
    </Combobox.Root>
  </Field.Root>
{:else if mode === 'field-validate-autocomplete'}
  <Field.Root validationMode="onBlur" {validate}>
    <Autocomplete.Root defaultValue="query">
      <Autocomplete.Trigger data-testid="trigger" />
    </Autocomplete.Root>
  </Field.Root>
{:else if mode === 'unmount-trigger'}
  <Combobox.Root {onOpenChange}>
    {#if showTrigger}
      <Combobox.Trigger data-testid="trigger" />
    {/if}
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input />
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'sparse-undefined'}
  <Combobox.Root {onValueChange}>
    <Combobox.Trigger>Open</Combobox.Trigger>
    <Combobox.Portal keepMounted>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value={undefined}>apple</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'textarea'}
  <Combobox.Root>
    <Combobox.Trigger>Open</Combobox.Trigger>
    <textarea aria-label="notes"></textarea>
  </Combobox.Root>
{:else if mode === 'reorder-closed'}
  <div>
    <Combobox.Root defaultValue="apple">
      <Combobox.Trigger data-testid="trigger">
        <Combobox.Value />
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              {#each order as entry (entry)}
                <Combobox.Item value={entry}>{entry}</Combobox.Item>
              {/each}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
    <button
      type="button"
      data-testid="reorder"
      onclick={() => {
        order = ['apricot', 'apple', 'banana'];
      }}
    >
      reorder
    </button>
  </div>
{:else if mode === 'remove-indexed'}
  <Combobox.Root>
    <Combobox.Trigger data-testid="trigger">
      <Combobox.Value />
    </Combobox.Trigger>
    <button type="button" onclick={() => (showBanana = false)}>Remove banana</button>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="apple" index={0}>Apple</Combobox.Item>
            {#if showBanana}
              <Combobox.Item value="banana" index={1}>Banana</Combobox.Item>
            {/if}
            <Combobox.Item value="blueberry" index={2}>Blueberry</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else}
  <Combobox.Root
    {disabled}
    {readOnly}
    {required}
    {multiple}
    {defaultValue}
    {items}
    {onOpenChange}
    {onValueChange}
  >
    {#if withInputOutside}
      <Combobox.Input data-testid="input" />
    {/if}
    {#if nonNative}
      <Combobox.Trigger disabled={triggerDisabled} nativeButton={false} data-testid="trigger">
        {#snippet render(props)}
          <div {...props}>Open</div>
        {/snippet}
      </Combobox.Trigger>
    {:else}
      <Combobox.Trigger disabled={triggerDisabled} data-testid="trigger">
        {#if withValue}
          <Combobox.Value {placeholder} />
        {:else}
          Open
        {/if}
      </Combobox.Trigger>
    {/if}
    <Combobox.Portal {keepMounted}>
      <Combobox.Positioner {side}>
        <Combobox.Popup>
          {#if withInputInside}
            <Combobox.Input data-testid="input" />
          {/if}
          {#if items}
            <Combobox.List>
              {#snippet item(entry: string)}
                <Combobox.Item value={entry}>{entry}</Combobox.Item>
              {/snippet}
            </Combobox.List>
          {:else}
            <Combobox.List>
              <Combobox.Item value="alpha">Alpha</Combobox.Item>
              <Combobox.Item value="beta">Beta</Combobox.Item>
            </Combobox.List>
          {/if}
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{/if}
