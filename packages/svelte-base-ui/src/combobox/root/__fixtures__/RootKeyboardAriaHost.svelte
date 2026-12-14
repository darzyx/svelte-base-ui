<script lang="ts">
  import { Combobox } from '../../index.js';
  import { Field } from '../../../field/index.js';
  import { Form } from '../../../form/index.js';

  let {
    mode = 'keyboard-static',
    items,
    defaultOpen = false,
    open: openProp,
    inline: _inline = false,
    grid = false,
    defaultValue,
    name: _name,
    autoComplete: _autoComplete,
    disabled = false,
    readOnly = false,
    withEmpty = false,
    withField = false,
    popupId,
    onOuterKeyDown,
    onValueChange,
    onInputValueChange,
    validate,
  }: Record<string, any> = $props();

  const countryNames: Record<string, string> = {
    US: 'United States',
    CA: 'Canada',
  };
</script>

{#if mode === 'keyboard-static'}
  <Combobox.Root {defaultOpen}>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="apple">apple</Combobox.Item>
            <Combobox.Item value="banana">banana</Combobox.Item>
            <Combobox.Item value="cherry">cherry</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'keyboard-items'}
  <Combobox.Root items={items ?? ['apple', 'banana', 'cherry']} {defaultOpen}>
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
{:else if mode === 'keyboard-manual-indices'}
  <Combobox.Root items={['apple', 'banana', 'cherry']}>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(entry: string, index: number)}
              <Combobox.Item value={entry} {index}>{entry}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'keyboard-escape-inline'}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    data-testid="outer"
    onkeydown={(event) => {
      if (event.key === 'Escape') {
        onOuterKeyDown?.();
      }
    }}
  >
    <Combobox.Root inline defaultOpen>
      <Combobox.Input data-testid="input" />
      <Combobox.List>
        <Combobox.Item value="a">a</Combobox.Item>
        <Combobox.Item value="b">b</Combobox.Item>
      </Combobox.List>
    </Combobox.Root>
  </div>
{:else if mode === 'keyboard-inline-enter'}
  <Combobox.Root inline items={['Apple', 'Banana']}>
    <Combobox.Input data-testid="input" />
    <Combobox.List>
      {#snippet item(entry: string)}
        <Combobox.Item value={entry}>{entry}</Combobox.Item>
      {/snippet}
    </Combobox.List>
  </Combobox.Root>
{:else if mode === 'keyboard-escape-empty'}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    onkeydown={(event) => {
      if (event.key === 'Escape') {
        onOuterKeyDown?.();
      }
    }}
  >
    <Combobox.Root defaultOpen items={[]}>
      <Combobox.Input />
      <Combobox.Portal>
        <Combobox.Positioner data-testid="positioner">
          <Combobox.Popup>
            <Combobox.List>
              {#snippet item(entry: string)}
                <Combobox.Item value={entry}>{entry}</Combobox.Item>
              {/snippet}
            </Combobox.List>
            {#if withEmpty}
              <Combobox.Empty>No results.</Combobox.Empty>
            {/if}
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </div>
{:else if mode === 'aria-closed'}
  <Combobox.Root>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner />
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'aria-open'}
  <Combobox.Root defaultOpen>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List />
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'aria-inline'}
  <Combobox.Root inline open={openProp} {grid} {items}>
    <Combobox.Input data-testid="input" />
    {#if items}
      <Combobox.List>
        {#snippet item(entry: string)}
          <Combobox.Item value={entry}>{entry}</Combobox.Item>
        {/snippet}
      </Combobox.List>
    {:else}
      <Combobox.List />
    {/if}
  </Combobox.Root>
{:else if mode === 'aria-item-highlight'}
  <Combobox.Root defaultOpen>
    <Combobox.Input data-testid="input" />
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
{:else if mode === 'aria-trigger-controls'}
  <Combobox.Root defaultOpen>
    <Combobox.Trigger>trigger</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup id={popupId}>
          <Combobox.Input data-testid="input" />
          <Combobox.List />
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'aria-trigger-render-id'}
  <Combobox.Root defaultOpen>
    <Combobox.Trigger>trigger</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          {#snippet render(props)}
            <div {...props} id="custom-render-id">
              <Combobox.Input data-testid="input" />
              <Combobox.List />
            </div>
          {/snippet}
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'autofill-basic'}
  <Combobox.Root name="test" {onInputValueChange}>
    <Combobox.Input />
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
{:else if mode === 'autofill-locked'}
  {#if withField}
    <Form errors={{ test: 'test' }}>
      <Field.Root name="test">
        <Combobox.Root {readOnly} {disabled} {onValueChange} {onInputValueChange}>
          <Combobox.Input data-testid="input" />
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
        <Field.Error data-testid="error" />
      </Field.Root>
    </Form>
  {:else}
    <Combobox.Root name="test" {readOnly} {disabled} {onValueChange} {onInputValueChange}>
      <Combobox.Input data-testid="input" />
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
  {/if}
{:else if mode === 'autofill-items'}
  <Combobox.Root name="test" items={['a', 'b', 'c']} {defaultValue}>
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
{:else if mode === 'autofill-objects'}
  <Combobox.Root
    name="country"
    items={[
      { country: 'United States', code: 'US' },
      { country: 'Canada', code: 'CA' },
    ]}
    itemToStringLabel={(entry: any) => entry.country}
    itemToStringValue={(entry: any) => entry.code}
    {onValueChange}
    defaultOpen
  >
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(entry: any)}
              <Combobox.Item value={entry}>{entry.country}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'autofill-rendered-label'}
  <Combobox.Root name="country">
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="US">United States</Combobox.Item>
            <Combobox.Item value="CA">Canada</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'autofill-serialized-priority'}
  <Combobox.Root name="country">
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="CA">US</Combobox.Item>
            <Combobox.Item value="US">United States</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'autofill-empty-earlier'}
  <Combobox.Root name="country">
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="US"></Combobox.Item>
            <Combobox.Item value="CA">Canada</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'autofill-items-rendered-label'}
  <Combobox.Root name="country" items={['US', 'CA']}>
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(code: string)}
              <Combobox.Item value={code}>{countryNames[code]}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'autofill-items-serialized'}
  <Combobox.Root name="country" items={['US', 'CA']}>
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(code: string)}
              <Combobox.Item value={code}>{code}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'autofill-field-dirty'}
  <Field.Root validationMode="onChange" {validate}>
    <Combobox.Root name="country">
      <Combobox.Input data-testid="input" />
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              <Combobox.Item value="US">United States</Combobox.Item>
              <Combobox.Item value="CA">Canada</Combobox.Item>
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </Field.Root>
{:else if mode === 'autofill-canceled-form'}
  <Form errors={{ country: 'server error' }}>
    <Field.Root name="country">
      <Combobox.Root
        onValueChange={(_val: any, eventDetails: any) => {
          eventDetails.cancel();
        }}
      >
        <Combobox.Trigger data-testid="trigger" />
        <Combobox.Portal>
          <Combobox.Positioner>
            <Combobox.Popup>
              <Combobox.Input />
              <Combobox.List>
                <Combobox.Item value="US">United States</Combobox.Item>
                <Combobox.Item value="CA">Canada</Combobox.Item>
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
      <Field.Error data-testid="error" />
    </Field.Root>
  </Form>
{:else if mode === 'autofill-canceled-field'}
  <Field.Root>
    <Combobox.Root
      name="country"
      onValueChange={(_val: any, eventDetails: any) => {
        eventDetails.cancel();
      }}
    >
      <Combobox.Trigger data-testid="trigger" />
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.Input />
            <Combobox.List>
              <Combobox.Item value="US">United States</Combobox.Item>
              <Combobox.Item value="CA">Canada</Combobox.Item>
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </Field.Root>
{:else if mode === 'autocomplete-attr'}
  <Combobox.Root name="country" autoComplete="country">
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="US">United States</Combobox.Item>
            <Combobox.Item value="CA">Canada</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{/if}
