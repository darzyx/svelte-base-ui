<script lang="ts">
  import { Combobox } from '../index.js';
  import { Autocomplete } from '../../autocomplete/index.js';
  import { Field } from '../../field/index.js';
  import type {
    ComboboxHighlightEventDetails,
    ComboboxRootChangeEventDetails,
  } from '../types.js';

  interface Props {
    scenario:
      | 'ac-controlled-burst'
      | 'ac-both-pointer-external'
      | 'ac-submit-outside-field'
      | 'ac-refresh-highlight'
      | 'cb-labels-exposed'
      | 'cb-refresh-grouped'
      | 'cb-refresh-equality'
      | 'cb-space'
      | 'cb-data-instant'
      | 'cb-data-instant-controlled'
      | 'cb-hidden-input-type'
      | 'cb-hidden-input-field'
      | 'cb-hidden-input-ref'
      | 'cb-hidden-input-size'
      | 'cb-spaces-selected'
      | 'cb-arrow-reopen-exit'
      | 'cb-enable-root-sync'
      | 'cb-group-label-render'
      | 'cb-label-render'
      | 'cb-input-group-portal';
    mode?: 'none' | 'list' | 'inline' | 'both';
    items?: any[];
    filteredItems?: any[];
    value?: any;
    defaultValue?: any;
    multiple?: boolean;
    keepHighlight?: boolean;
    autoHighlight?: boolean | 'always';
    open?: boolean;
    name?: string;
    autoComplete?: string;
    required?: boolean;
    omitLabelId?: boolean;
    disableFirstItem?: boolean;
    isItemEqualToValue?: (a: any, b: any) => boolean;
    itemToStringLabel?: (item: any) => string;
    itemToStringValue?: (item: any) => string;
    onValueChange?: (value: any, details: any) => void;
    onOpenChange?: (open: boolean, details: ComboboxRootChangeEventDetails) => void;
    onItemHighlighted?: (value: any, details: ComboboxHighlightEventDetails) => void;
    onFormSubmit?: (event: SubmitEvent) => void;
    onInputRef?: (el: HTMLInputElement | null) => void;
    onEffectDisabledCheck?: (state: { input: boolean; trigger: boolean }) => void;
    onSetExternalOpen?: (fn: (open: boolean) => void) => void;
  }

  let {
    scenario,
    mode = 'list',
    items = [],
    filteredItems,
    value,
    defaultValue,
    multiple = false,
    keepHighlight = false,
    autoHighlight = false,
    open,
    name,
    autoComplete,
    required = false,
    omitLabelId = false,
    disableFirstItem = false,
    isItemEqualToValue,
    itemToStringLabel,
    itemToStringValue,
    onValueChange,
    onOpenChange,
    onItemHighlighted,
    onFormSubmit,
    onInputRef,
    onEffectDisabledCheck,
    onSetExternalOpen,
  }: Props = $props();

  let controlledAcValue = $state('');
  let boundHiddenInputRef = $state<HTMLInputElement | null>(null);
  $effect(() => {
    if (scenario === 'cb-hidden-input-ref') {
      onInputRef?.(boundHiddenInputRef);
    }
  });

  let controlledOpen = $state(false);
  $effect(() => {
    onSetExternalOpen?.((next) => {
      controlledOpen = next;
    });
  });

  let disabledState = $state(true);
  let cbInputEl = $state<HTMLInputElement | null>(null);
  let cbTriggerEl = $state<HTMLButtonElement | null>(null);
  $effect(() => {
    if (scenario === 'cb-enable-root-sync' && !disabledState && cbInputEl && cbTriggerEl) {
      onEffectDisabledCheck?.({
        input: cbInputEl.disabled,
        trigger: cbTriggerEl.disabled,
      });
      cbInputEl.focus();
    }
  });
</script>

{#if scenario === 'ac-controlled-burst'}
  <Autocomplete.Root
    {mode}
    value={controlledAcValue}
    onValueChange={(nextValue, details) => {
      onValueChange?.(nextValue, details);
      controlledAcValue = nextValue;
    }}
  >
    <Autocomplete.Input />
  </Autocomplete.Root>
{:else if scenario === 'ac-both-pointer-external'}
  <button type="button" onclick={() => (controlledAcValue = 'ba')}>update value</button>
  <Autocomplete.Root
    mode="both"
    items={['apple', 'banana']}
    value={controlledAcValue}
    onValueChange={(nextValue) => {
      controlledAcValue = nextValue;
    }}
  >
    <Autocomplete.Input />
    <Autocomplete.Portal>
      <Autocomplete.Positioner>
        <Autocomplete.Popup>
          <Autocomplete.List>
            {#snippet item(entry: string)}
              <Autocomplete.Item value={entry}>{entry}</Autocomplete.Item>
            {/snippet}
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{:else if scenario === 'ac-submit-outside-field'}
  <form
    onsubmit={(e) => {
      e.preventDefault();
      onFormSubmit?.(e);
    }}
  >
    <Autocomplete.Root items={['apple', 'banana']} submitOnItemClick name="fruit">
      <Autocomplete.Trigger>Open</Autocomplete.Trigger>
      <Autocomplete.Portal>
        <Autocomplete.Positioner>
          <Autocomplete.Popup>
            <Autocomplete.Input data-testid="popup-input" />
            <Autocomplete.List>
              {#snippet item(entry: string)}
                <Autocomplete.Item value={entry}>{entry}</Autocomplete.Item>
              {/snippet}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  </form>
{:else if scenario === 'ac-refresh-highlight'}
  <Autocomplete.Root
    open={open ?? true}
    {items}
    {mode}
    {defaultValue}
    {autoHighlight}
    {keepHighlight}
    {itemToStringValue}
    {onItemHighlighted}
  >
    <Autocomplete.Input />
    <Autocomplete.Portal>
      <Autocomplete.Positioner>
        <Autocomplete.Popup>
          <Autocomplete.List>
            {#snippet item(entry: string)}
              <Autocomplete.Item value={entry}>
                {itemToStringValue ? itemToStringValue(entry) : entry}
              </Autocomplete.Item>
            {/snippet}
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{:else if scenario === 'cb-labels-exposed'}
  <label for="cb-input-ext">External label</label>
  <label>
    Wrapping label
    <Combobox.Root items={['Apple', 'Banana']} defaultOpen>
      <Combobox.Input id="cb-input-ext" />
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
    </Combobox.Root>
  </label>
{:else if scenario === 'cb-refresh-grouped'}
  <Combobox.Root
    {filteredItems}
    {multiple}
    {value}
    {isItemEqualToValue}
    {itemToStringLabel}
    {onValueChange}
    {onItemHighlighted}
  >
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(group: { name: string; items: { name: string }[] })}
              <Combobox.Group items={group.items}>
                <Combobox.Collection>
                  {#snippet item(entry: { name: string })}
                    <Combobox.Item value={entry}>{entry.name}</Combobox.Item>
                  {/snippet}
                </Combobox.Collection>
              </Combobox.Group>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'cb-refresh-equality'}
  <Combobox.Root {items} {isItemEqualToValue} {onValueChange}>
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(entry: { label: string; rank: number })}
              <Combobox.Item value={entry}>{entry.label}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'cb-space'}
  <Combobox.Root items={['Apple', 'Apricot', 'Banana']} defaultOpen {onValueChange}>
    <Combobox.Input />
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
  </Combobox.Root>
{:else if scenario === 'cb-data-instant'}
  <Combobox.Root items={['apple', 'banana']}>
    <Combobox.Input data-testid="input" />
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal keepMounted>
      <Combobox.Positioner data-testid="positioner">
        <Combobox.Popup data-testid="popup">
          <Combobox.List>
            {#snippet item(entry: string)}
              <Combobox.Item value={entry}>{entry}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'cb-data-instant-controlled'}
  <Combobox.Root
    items={['apple', 'banana']}
    open={controlledOpen}
    onOpenChange={(nextOpen, details) => {
      onOpenChange?.(nextOpen, details);
      controlledOpen = nextOpen;
    }}
  >
    <Combobox.Input data-testid="input" />
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal keepMounted>
      <Combobox.Positioner data-testid="positioner">
        <Combobox.Popup data-testid="popup">
          <Combobox.List>
            {#snippet item(entry: string)}
              <Combobox.Item value={entry}>{entry}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'cb-hidden-input-type'}
  <Combobox.Root {name} {autoComplete} {required}>
    <Combobox.Input data-testid="input" />
  </Combobox.Root>
{:else if scenario === 'cb-hidden-input-field'}
  <Field.Root>
    <Combobox.Root>
      <Combobox.Input data-testid="input" />
    </Combobox.Root>
  </Field.Root>
{:else if scenario === 'cb-hidden-input-ref'}
  <Combobox.Root bind:inputRef={boundHiddenInputRef}>
    <Combobox.Input data-testid="input" />
  </Combobox.Root>
{:else if scenario === 'cb-hidden-input-size'}
  <Combobox.Root required>
    <Combobox.Input data-testid="input" />
  </Combobox.Root>
{:else if scenario === 'cb-spaces-selected'}
  <Combobox.Root {items} {defaultValue}>
    <Combobox.Input data-testid="input" />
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
  </Combobox.Root>
{:else if scenario === 'cb-arrow-reopen-exit'}
  <Combobox.Root items={['apple', 'banana', 'cherry']} defaultOpen>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup" class="animation-test-popup">
          <Combobox.List>
            {#snippet item(entry: string)}
              <Combobox.Item value={entry} disabled={disableFirstItem && entry === 'apple'}>
                {entry}
              </Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'cb-enable-root-sync'}
  <button type="button" onclick={() => (disabledState = false)}>enable</button>
  <Combobox.Root disabled={disabledState} items={['apple']}>
    <Combobox.Input bind:ref={cbInputEl} />
    <Combobox.Trigger bind:ref={cbTriggerEl}>Open</Combobox.Trigger>
  </Combobox.Root>
{:else if scenario === 'cb-group-label-render'}
  <Combobox.Root open>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Group>
            {#if omitLabelId}
              <Combobox.GroupLabel>
                {#snippet render(props)}
                  <div {...props} id={undefined}>Label</div>
                {/snippet}
              </Combobox.GroupLabel>
            {:else}
              <Combobox.GroupLabel>
                {#snippet render(props)}
                  <div {...props} id="custom">Label</div>
                {/snippet}
              </Combobox.GroupLabel>
            {/if}
          </Combobox.Group>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'cb-label-render'}
  <Combobox.Root>
    {#if omitLabelId}
      <Combobox.Label>
        {#snippet render(props)}
          <div {...props} id={undefined}>Fruit</div>
        {/snippet}
      </Combobox.Label>
    {:else}
      <Combobox.Label>
        {#snippet render(props)}
          <div {...props} id="custom">Fruit</div>
        {/snippet}
      </Combobox.Label>
    {/if}
    <Combobox.Trigger>Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input />
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{/if}
