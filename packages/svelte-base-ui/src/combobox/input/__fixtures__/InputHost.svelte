<script lang="ts">
  import { Combobox } from '../../index.js';
  import { Field } from '../../../field/index.js';
  import { DirectionProvider } from '../../../direction-provider/index.js';

  let {
    mode = 'basic',
    disabled = false,
    inputDisabled = false,
    readOnly = false,
    required = false,
    multiple = false,
    inline = false,
    defaultOpen = false,
    open = $bindable(),
    openOnInputClick = true,
    defaultValue,
    defaultInputValue,
    items,
    filter,
    onInputValueChange,
    onOpenChange,
    onValueChange,
    onOuterKeyDown,
    side,
  }: Record<string, any> = $props();

  let controlledInput = $state('');
  let inlineItems = $state(['apple']);
</script>

{#if mode === 'field-disabled'}
  <Field.Root disabled>
    <Combobox.Root>
      <Combobox.Input data-testid="input" />
    </Combobox.Root>
  </Field.Root>
{:else if mode === 'textarea'}
  <Combobox.Root {inline} items={['apple', 'banana']}>
    <Combobox.Input>
      {#snippet render(props)}
        <textarea {...props} data-testid="input"></textarea>
      {/snippet}
    </Combobox.Input>
    {#if inline}
      <Combobox.List>
        {#snippet item(entry: string)}
          <Combobox.Item value={entry}>{entry}</Combobox.Item>
        {/snippet}
      </Combobox.List>
    {:else}
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              {#snippet item(entry: string)}
                <Combobox.Item value={entry}>{entry}</Combobox.Item>
              {/snippet}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    {/if}
  </Combobox.Root>
{:else if mode === 'multiple-disabled-chips'}
  <Combobox.Root multiple disabled defaultValue={['apple']}>
    <Combobox.Input data-testid="input" />
    <Combobox.Chips>
      <Combobox.Chip data-testid="chip">
        apple
        <Combobox.ChipRemove data-testid="remove" />
      </Combobox.Chip>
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
{:else if mode === 'multiple-readonly-chips'}
  <Combobox.Root multiple readOnly defaultValue={['apple', 'banana']} {onValueChange}>
    <Combobox.Chips>
      <Combobox.Value>
        {#snippet children(val: string[])}
          {#each val as item (item)}
            <Combobox.Chip>{item}</Combobox.Chip>
          {/each}
          <Combobox.Input data-testid="input" />
        {/snippet}
      </Combobox.Value>
    </Combobox.Chips>
  </Combobox.Root>
{:else if mode === 'escape-clear'}
  <Combobox.Root items={['apple', 'banana']} defaultValue="apple">
    <Combobox.Input data-testid="input" />
    <Combobox.Clear data-testid="clear" />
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
{:else if mode === 'overflow-input'}
  <Combobox.Root>
    <Combobox.Input style="width: 64px; font-size: 20px;" />
  </Combobox.Root>
{:else if mode === 'controlled-caret'}
  <Combobox.Root
    inputValue={controlledInput}
    onInputValueChange={(next) => {
      controlledInput = next;
    }}
  >
    <Combobox.Input />
  </Combobox.Root>
{:else if mode === 'chips-nav'}
  <Combobox.Root
    multiple
    {openOnInputClick}
    defaultValue={['apple', 'banana', 'cherry']}
    {onValueChange}
  >
    <Combobox.Chips>
      <Combobox.Chip data-testid="chip-apple">apple</Combobox.Chip>
      <Combobox.Chip data-testid="chip-banana">banana</Combobox.Chip>
      <Combobox.Chip data-testid="chip-cherry">cherry</Combobox.Chip>
      <Combobox.Input data-testid="input" />
    </Combobox.Chips>
  </Combobox.Root>
{:else if mode === 'chips-outside-tab'}
  <div>
    <button data-testid="outside">outside</button>
    <Combobox.Root multiple defaultValue={['apple', 'banana', 'cherry']} {onValueChange}>
      <Combobox.Chips>
        <Combobox.Chip data-testid="chip-apple">apple</Combobox.Chip>
        <Combobox.Chip data-testid="chip-banana">banana</Combobox.Chip>
        <Combobox.Chip data-testid="chip-cherry">cherry</Combobox.Chip>
        <Combobox.Input data-testid="input" />
      </Combobox.Chips>
    </Combobox.Root>
  </div>
{:else if mode === 'chips-none-rendered'}
  <Combobox.Root multiple defaultValue={['apple']}>
    <Combobox.Chips>
      <Combobox.Input />
    </Combobox.Chips>
  </Combobox.Root>
{:else if mode === 'number-input'}
  <Combobox.Root multiple defaultValue={['apple']}>
    <Combobox.Chips>
      <Combobox.Chip data-testid="chip">apple</Combobox.Chip>
      <Combobox.Input>
        {#snippet render(props)}
          <input {...props} type="number" />
        {/snippet}
      </Combobox.Input>
    </Combobox.Chips>
  </Combobox.Root>
{:else if mode === 'inline-remove'}
  <div>
    <Combobox.Root inline open items={inlineItems}>
      <Combobox.Input />
      <Combobox.List>
        {#snippet item(entry: string)}
          <Combobox.Item value={entry}>{entry}</Combobox.Item>
        {/snippet}
      </Combobox.List>
    </Combobox.Root>
    <button type="button" onclick={() => (inlineItems = [])}>remove items</button>
  </div>
{:else if mode === 'escape-outer'}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div onkeydown={onOuterKeyDown}>
    <Combobox.Root {multiple} {inline} {defaultValue} {onValueChange}>
      <Combobox.Input />
    </Combobox.Root>
  </div>
{:else if mode === 'chips-sliced'}
  <Combobox.Root multiple defaultValue={['apple', 'banana', 'cherry']} {onValueChange}>
    <Combobox.Chips>
      <Combobox.Value>
        {#snippet children(val: string[])}
          {#each val.slice(0, 2) as item (item)}
            <Combobox.Chip>{item}</Combobox.Chip>
          {/each}
          <Combobox.Input data-testid="input" />
        {/snippet}
      </Combobox.Value>
    </Combobox.Chips>
  </Combobox.Root>
{:else if mode === 'chips-tab-back'}
  <Combobox.Root multiple open={false} defaultValue={['apple', 'banana', 'cherry']} {onValueChange}>
    <Combobox.Chips>
      <Combobox.Value>
        {#snippet children(val: string[])}
          {#each val as item (item)}
            <Combobox.Chip data-testid={item}>{item}</Combobox.Chip>
          {/each}
          <Combobox.Input data-testid="input" />
        {/snippet}
      </Combobox.Value>
    </Combobox.Chips>
  </Combobox.Root>
{:else if mode === 'chips-summary-only'}
  <Combobox.Root multiple defaultValue={['apple', 'banana']} {onValueChange}>
    <Combobox.Chips>
      <Combobox.Value>
        {#snippet children(val: string[])}
          <span>{`+${val.length} selected`}</span>
          <Combobox.Input data-testid="input" />
        {/snippet}
      </Combobox.Value>
    </Combobox.Chips>
  </Combobox.Root>
{:else if mode === 'tab-out'}
  <div>
    <Combobox.Root>
      <Combobox.Input />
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
    <button type="button" data-testid="button">button</button>
  </div>
{:else if mode === 'gecko-rtl'}
  <DirectionProvider direction="rtl">
    <Combobox.Root defaultInputValue="apple">
      <Combobox.Input />
    </Combobox.Root>
  </DirectionProvider>
{:else}
  <Combobox.Root
    {disabled}
    {readOnly}
    {required}
    {multiple}
    {defaultOpen}
    bind:open
    {openOnInputClick}
    {defaultValue}
    {defaultInputValue}
    {items}
    {filter}
    {onInputValueChange}
    {onOpenChange}
    {onValueChange}
  >
    <Combobox.Input disabled={inputDisabled} data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner {side}>
        <Combobox.Popup>
          {#if items}
            <Combobox.List>
              {#snippet item(entry: string)}
                <Combobox.Item value={entry}>{entry}</Combobox.Item>
              {/snippet}
            </Combobox.List>
          {:else}
            <Combobox.List>
              <Combobox.Item value="apple">apple</Combobox.Item>
              <Combobox.Item value="banana">banana</Combobox.Item>
            </Combobox.List>
          {/if}
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{/if}
