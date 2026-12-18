<script lang="ts">
  import { Autocomplete } from '../index.js';
  import { Field } from '../../field/index.js';
  import { Form } from '../../form/index.js';
  import { Input } from '../../input/index.js';
  import { Switch } from '../../switch/index.js';

  let {
    scenario = 'items-basic',
    items,
    filter,
    mode = 'list',
    locale,
    value,
    defaultValue,
    open,
    defaultOpen = false,
    autoHighlight = false,
    keepHighlight = false,
    openOnInputClick = false,
    inline: _inline = false,
    readOnly = false,
    disabled = false,
    required = false,
    keepMounted = false,
    submitOnItemClick = false,
    name,
    form: _form,
    autocompleteAttr,
    itemToStringValue,
    onValueChange,
    onOpenChange,
    onOpenChangeComplete: _onOpenChangeComplete,
    onItemHighlighted,
    onSubmit,
    fieldName,
    fieldInvalid = false,
    fieldValidationMode,
    fieldValidate,
    formErrors,
    staticItems = ['alpha', 'beta'],
    listStyle,
  }: {
    scenario?:
      | 'separator'
      | 'keyboard-tab'
      | 'input-inside-popup'
      | 'field-autofill'
      | 'popup-autofill'
      | 'static-basic'
      | 'readonly-input-only'
      | 'autocomplete-attr'
      | 'placeholder-attrs'
      | 'items-basic'
      | 'inline-with-outside'
      | 'async-popup'
      | 'async-inline'
      | 'async-inline-blur'
      | 'mode-controlled-external'
      | 'submit-form-field'
      | 'submit-unscoped-switch'
      | 'submit-external-form'
      | 'form-field-input-only'
      | 'form-field-popup-input'
      | 'form-field-inline'
      | 'form-field-outside-input-group'
      | 'form-external'
      | 'form-required-error'
      | 'form-errors-clear'
      | 'form-static-items'
      | 'form-items-submit'
      | 'form-list-enter'
      | 'object-label'
      | 'object-custom'
      | 'object-value'
      | 'field-attrs'
      | 'field-label'
      | 'field-description'
      | 'scroll-list';
    items?: any[];
    filter?: any;
    mode?: 'list' | 'both' | 'inline' | 'none';
    locale?: Intl.LocalesArgument;
    value?: any;
    defaultValue?: string;
    open?: boolean;
    defaultOpen?: boolean;
    autoHighlight?: boolean | 'always';
    keepHighlight?: boolean;
    openOnInputClick?: boolean;
    inline?: boolean;
    readOnly?: boolean;
    disabled?: boolean;
    required?: boolean;
    keepMounted?: boolean;
    submitOnItemClick?: boolean;
    name?: string;
    form?: string;
    autocompleteAttr?: string;
    itemToStringValue?: (item: any) => string;
    onValueChange?: (val: any, details: any) => void;
    onOpenChange?: (open: boolean, details: any) => void;
    onOpenChangeComplete?: (open: boolean) => void;
    onItemHighlighted?: (item: any, details: any) => void;
    onSubmit?: (event: SubmitEvent) => void;
    fieldName?: string;
    fieldInvalid?: boolean;
    fieldValidationMode?: 'onSubmit' | 'onBlur' | 'onChange';
    fieldValidate?: (
      value: unknown,
    ) => string | string[] | null | Promise<string | string[] | null>;
    formErrors?: Record<string, string | string[]>;
    staticItems?: Array<string | { value: string; label: string }>;
    listStyle?: string;
  } = $props();

  let controlledValue = $state('');
</script>

{#if scenario === 'separator'}
  <Autocomplete.Separator orientation="vertical" />
{:else if scenario === 'keyboard-tab'}
  <Autocomplete.Root items={['alpha', 'alpine', 'beta']} autoHighlight>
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
    <button type="button">after</button>
  </Autocomplete.Root>
{:else if scenario === 'input-inside-popup'}
  <Autocomplete.Root items={['alpha', 'alpine', 'beta']} {autoHighlight} {onValueChange}>
    <Autocomplete.Trigger data-testid="trigger">
      <Autocomplete.Value />
    </Autocomplete.Trigger>
    <Autocomplete.Portal {keepMounted}>
      <Autocomplete.Positioner>
        <Autocomplete.Popup aria-label="Commands">
          <Autocomplete.Input data-testid="input" />
          <Autocomplete.List>
            {#snippet item(entry: string)}
              <Autocomplete.Item value={entry}>{entry}</Autocomplete.Item>
            {/snippet}
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{:else if scenario === 'popup-autofill'}
  <Autocomplete.Root
    name={name ?? 'search'}
    {defaultValue}
    {readOnly}
    {disabled}
    {onValueChange}
  >
    <Autocomplete.Trigger>
      <Autocomplete.Value />
    </Autocomplete.Trigger>
    <Autocomplete.Portal>
      <Autocomplete.Positioner>
        <Autocomplete.Popup>
          <Autocomplete.Input />
          <Autocomplete.List>
            <Autocomplete.Item value="alpha">alpha</Autocomplete.Item>
            <Autocomplete.Item value="beta">beta</Autocomplete.Item>
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{:else if scenario === 'field-autofill'}
  <Field.Root name={fieldName ?? 'auto'}>
    <Autocomplete.Root {defaultValue} {readOnly} {disabled} {onValueChange}>
      <Autocomplete.Input data-testid="input" />
      <Autocomplete.Portal>
        <Autocomplete.Positioner>
          <Autocomplete.Popup>
            <Autocomplete.List>
              <Autocomplete.Item value="alpha">alpha</Autocomplete.Item>
              <Autocomplete.Item value="beta">beta</Autocomplete.Item>
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  </Field.Root>
{:else if scenario === 'static-basic'}
  <Autocomplete.Root
    {defaultValue}
    {open}
    {defaultOpen}
    {readOnly}
    {disabled}
    {mode}
    {autoHighlight}
    {keepHighlight}
    {openOnInputClick}
    {onValueChange}
    {onOpenChange}
    {onItemHighlighted}
  >
    <Autocomplete.Input data-testid="input" />
    <Autocomplete.Portal>
      <Autocomplete.Positioner>
        <Autocomplete.Popup>
          <Autocomplete.List>
            {#each staticItems as entry, i (i)}
              {#if typeof entry === 'string'}
                <Autocomplete.Item value={entry}>{entry}</Autocomplete.Item>
              {:else}
                <Autocomplete.Item value={entry.value}>{entry.label}</Autocomplete.Item>
              {/if}
            {/each}
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{:else if scenario === 'readonly-input-only'}
  <Autocomplete.Root defaultValue="" {readOnly} {mode}>
    <Autocomplete.Input data-testid="input" />
  </Autocomplete.Root>
{:else if scenario === 'autocomplete-attr'}
  <Autocomplete.Root name={name ?? 'search'}>
    <Autocomplete.Input autocomplete={autocompleteAttr as any} />
    <Autocomplete.Portal>
      <Autocomplete.Positioner>
        <Autocomplete.Popup>
          <Autocomplete.List>
            <Autocomplete.Item value="alpha">alpha</Autocomplete.Item>
            <Autocomplete.Item value="beta">beta</Autocomplete.Item>
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{:else if scenario === 'placeholder-attrs'}
  <Autocomplete.Root items={['alpha', 'beta']} openOnInputClick>
    <Autocomplete.InputGroup data-testid="group">
      <Autocomplete.Input data-testid="input" />
      <Autocomplete.Trigger data-testid="trigger" />
    </Autocomplete.InputGroup>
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
{:else if scenario === 'items-basic'}
  <Autocomplete.Root
    {items}
    {filter}
    {mode}
    {locale}
    {value}
    {defaultValue}
    {open}
    {defaultOpen}
    {autoHighlight}
    {keepHighlight}
    {openOnInputClick}
    {itemToStringValue}
    {onValueChange}
    {onOpenChange}
    {onItemHighlighted}
  >
    <Autocomplete.Input data-testid="input" />
    <Autocomplete.Portal>
      <Autocomplete.Positioner>
        <Autocomplete.Popup>
          <Autocomplete.List>
            {#snippet item(entry: any)}
              <Autocomplete.Item value={entry}>
                {itemToStringValue ? itemToStringValue(entry) : entry}
              </Autocomplete.Item>
            {/snippet}
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{:else if scenario === 'inline-with-outside'}
  <Autocomplete.Root
    items={items ?? ['apple', 'banana', 'cherry']}
    {autoHighlight}
    {keepHighlight}
    open={true}
    inline
  >
    <Autocomplete.Input data-testid="input" />
    <Autocomplete.List>
      {#snippet item(entry: string)}
        <Autocomplete.Item value={entry}>{entry}</Autocomplete.Item>
      {/snippet}
    </Autocomplete.List>
  </Autocomplete.Root>
  <button type="button" data-testid="outside">outside</button>
{:else if scenario === 'async-popup'}
  <Autocomplete.Root
    items={items ?? []}
    autoHighlight={autoHighlight === false ? true : autoHighlight}
    filter={null}
    {open}
  >
    <Autocomplete.Input />
    <Autocomplete.Trigger data-testid="trigger" />
    <Autocomplete.Clear data-testid="clear" />
    <Autocomplete.Portal {keepMounted}>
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
{:else if scenario === 'async-inline'}
  <Autocomplete.Root inline defaultOpen autoHighlight items={items ?? []}>
    <Autocomplete.Input />
    <Autocomplete.List>
      {#snippet item(entry: string)}
        <Autocomplete.Item value={entry}>{entry}</Autocomplete.Item>
      {/snippet}
    </Autocomplete.List>
  </Autocomplete.Root>
{:else if scenario === 'async-inline-blur'}
  <Autocomplete.Root inline defaultOpen {autoHighlight} items={items ?? []}>
    <Autocomplete.Input />
    <Autocomplete.List>
      {#snippet item(entry: string)}
        <Autocomplete.Item value={entry}>{entry}</Autocomplete.Item>
      {/snippet}
    </Autocomplete.List>
  </Autocomplete.Root>
  <button type="button">Blur target</button>
{:else if scenario === 'mode-controlled-external'}
  <div>
    <button type="button" onclick={() => (controlledValue = 'ba')}>update value</button>
    <Autocomplete.Root
      mode="both"
      items={['apple', 'banana']}
      value={controlledValue}
      onValueChange={(next) => {
        controlledValue = next;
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
  </div>
{:else if scenario === 'submit-form-field'}
  <form onsubmit={onSubmit}>
    <Field.Root name={fieldName ?? 'q'}>
      <Autocomplete.Root items={items ?? ['alpha', 'alpine']} {autoHighlight} {submitOnItemClick}>
        <Autocomplete.Input />
        <Autocomplete.Portal>
          <Autocomplete.Positioner>
            <Autocomplete.Popup>
              <Autocomplete.List data-testid="listbox">
                {#snippet item(entry: string)}
                  <Autocomplete.Item value={entry}>{entry}</Autocomplete.Item>
                {/snippet}
              </Autocomplete.List>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
    </Field.Root>
  </form>
{:else if scenario === 'submit-unscoped-switch'}
  <form onsubmit={onSubmit}>
    <Autocomplete.Root items={['alpha']} submitOnItemClick>
      <Autocomplete.Input />
      <Autocomplete.Portal>
        <Autocomplete.Positioner>
          <Autocomplete.Popup>
            <Autocomplete.List>
              <Autocomplete.Item value="alpha">alpha</Autocomplete.Item>
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  </form>
  <Switch.Root aria-label="Unrelated switch" />
{:else if scenario === 'submit-external-form'}
  <form id="external-form" onsubmit={onSubmit}></form>
  <Autocomplete.Root items={['alpha', 'alpine']} name="q" form="external-form" submitOnItemClick>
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
{:else if scenario === 'form-field-input-only'}
  <Form onsubmit={onSubmit}>
    <Field.Root name={fieldName ?? 'search'}>
      <Autocomplete.Root>
        <Autocomplete.Input data-testid="input" />
      </Autocomplete.Root>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-field-popup-input'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="search">
      <Autocomplete.Root items={['alpha', 'alpine']} {defaultValue}>
        <Autocomplete.Trigger>
          <Autocomplete.Value />
        </Autocomplete.Trigger>
        <Autocomplete.Portal>
          <Autocomplete.Positioner>
            <Autocomplete.Popup>
              <Autocomplete.Input>
                {#snippet render(props)}
                  <Input {...props} data-testid="input" />
                {/snippet}
              </Autocomplete.Input>
              <Autocomplete.List>
                {#snippet item(entry: string)}
                  <Autocomplete.Item value={entry}>{entry}</Autocomplete.Item>
                {/snippet}
              </Autocomplete.List>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-field-inline'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="search">
      <Autocomplete.Root items={['alpha', 'alpine']} inline>
        <Autocomplete.Input data-testid="input" />
        <Autocomplete.List>
          {#snippet item(entry: string)}
            <Autocomplete.Item value={entry}>{entry}</Autocomplete.Item>
          {/snippet}
        </Autocomplete.List>
      </Autocomplete.Root>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-field-outside-input-group'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="search">
      <Autocomplete.Root items={['alpha', 'alpine']}>
        <Autocomplete.InputGroup>
          <Autocomplete.Input data-testid="input" />
          <Autocomplete.Trigger>Open</Autocomplete.Trigger>
        </Autocomplete.InputGroup>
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
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-external'}
  <form id="external-form" onsubmit={onSubmit}>
    <button type="submit">Submit</button>
  </form>
  <Autocomplete.Root name="query" form="external-form">
    <Autocomplete.Input data-testid="input" />
  </Autocomplete.Root>
{:else if scenario === 'form-required-error'}
  <Form>
    <Field.Root name="auto" data-testid="field">
      <Autocomplete.Root required>
        <Autocomplete.Input data-testid="input" />
      </Autocomplete.Root>
      <Field.Error match="valueMissing" data-testid="error">required</Field.Error>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-errors-clear'}
  <Form errors={formErrors ?? { autocomplete: 'test' }}>
    <Field.Root name="autocomplete">
      <Autocomplete.Root>
        <Autocomplete.Input data-testid="input" />
        <Autocomplete.Portal>
          <Autocomplete.Positioner>
            <Autocomplete.Popup>
              <Autocomplete.List>
                <Autocomplete.Item value="a">a</Autocomplete.Item>
                <Autocomplete.Item value="b">b</Autocomplete.Item>
              </Autocomplete.List>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
      <Field.Error data-testid="error" />
    </Field.Root>
  </Form>
{:else if scenario === 'form-static-items'}
  <Form onsubmit={onSubmit}>
    <Field.Root name={fieldName ?? 'query'}>
      <Autocomplete.Root>
        <Autocomplete.Input data-testid="input" />
        <Autocomplete.Portal>
          <Autocomplete.Positioner>
            <Autocomplete.Popup>
              <Autocomplete.List>
                {#each staticItems as entry, i (i)}
                  {#if typeof entry === 'string'}
                    <Autocomplete.Item value={entry}>{entry}</Autocomplete.Item>
                  {:else}
                    <Autocomplete.Item value={entry.value}>{entry.label}</Autocomplete.Item>
                  {/if}
                {/each}
              </Autocomplete.List>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
    </Field.Root>
    <button type="submit" data-testid="submit-btn">Submit</button>
  </Form>
{:else if scenario === 'form-items-submit'}
  <Form onsubmit={onSubmit}>
    <Field.Root name={fieldName ?? 'search'}>
      <Autocomplete.Root items={items ?? ['alpha', 'beta']} {openOnInputClick} {submitOnItemClick}>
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
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-list-enter'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="q">
      <Autocomplete.Root items={['alpha', 'alpine']} submitOnItemClick>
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
    </Field.Root>
  </Form>
{:else if scenario === 'object-label'}
  <Autocomplete.Root
    items={[{ label: 'United States' }, { label: 'Canada' }, { label: 'Australia' }]}
  >
    <Autocomplete.Input data-testid="input" />
    <Autocomplete.Portal>
      <Autocomplete.Positioner>
        <Autocomplete.Popup>
          <Autocomplete.List>
            {#snippet item(entry: { label: string })}
              <Autocomplete.Item value={entry}>{entry.label}</Autocomplete.Item>
            {/snippet}
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{:else if scenario === 'object-custom'}
  <Autocomplete.Root
    items={[{ country: 'United States' }, { country: 'Canada' }, { country: 'Australia' }]}
    itemToStringValue={(i: { country: string }) => i.country}
  >
    <Autocomplete.Input data-testid="input" />
    <Autocomplete.Portal>
      <Autocomplete.Positioner>
        <Autocomplete.Popup>
          <Autocomplete.List>
            {#snippet item(entry: { country: string })}
              <Autocomplete.Item value={entry}>{entry.country}</Autocomplete.Item>
            {/snippet}
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{:else if scenario === 'object-value'}
  <Autocomplete.Root
    items={[{ value: 'United States' }, { value: 'Canada' }, { value: 'Australia' }]}
  >
    <Autocomplete.Input data-testid="input" />
    <Autocomplete.Portal>
      <Autocomplete.Positioner>
        <Autocomplete.Popup>
          <Autocomplete.List>
            {#snippet item(entry: { value: string })}
              <Autocomplete.Item value={entry}>{entry.value}</Autocomplete.Item>
            {/snippet}
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{:else if scenario === 'field-attrs'}
  {#if fieldValidationMode === 'onSubmit'}
    <Form>
      <Field.Root validate={fieldValidate}>
        <Autocomplete.Root {required}>
          <Autocomplete.Input data-testid="input" />
          <Autocomplete.Portal>
            <Autocomplete.Positioner>
              <Autocomplete.Popup>
                <Autocomplete.List>
                  <Autocomplete.Item value="one">Option 1</Autocomplete.Item>
                  <Autocomplete.Item value="two">Option 2</Autocomplete.Item>
                </Autocomplete.List>
              </Autocomplete.Popup>
            </Autocomplete.Positioner>
          </Autocomplete.Portal>
        </Autocomplete.Root>
      </Field.Root>
      <button type="submit">submit</button>
    </Form>
  {:else}
    <Field.Root
      invalid={fieldInvalid}
      validationMode={fieldValidationMode}
      validate={fieldValidate}
    >
      <Autocomplete.Root {required} {defaultValue}>
        <Autocomplete.Input data-testid="input" />
        <Autocomplete.Portal>
          <Autocomplete.Positioner>
            <Autocomplete.Popup>
              <Autocomplete.List>
                <Autocomplete.Item value="">Select</Autocomplete.Item>
                <Autocomplete.Item value="1">Option 1</Autocomplete.Item>
              </Autocomplete.List>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
      <Field.Error data-testid="error" />
    </Field.Root>
  {/if}
{:else if scenario === 'field-label'}
  <Field.Root>
    <Autocomplete.Root>
      <Autocomplete.Input data-testid="input" />
      <Autocomplete.Portal>
        <Autocomplete.Positioner />
      </Autocomplete.Portal>
    </Autocomplete.Root>
    <Field.Label data-testid="label" nativeLabel={false}>
      {#snippet render(props)}
        <span {...props}>Label</span>
      {/snippet}
    </Field.Label>
  </Field.Root>
{:else if scenario === 'field-description'}
  <Field.Root>
    <Autocomplete.Root>
      <Autocomplete.Input data-testid="input" />
      <Autocomplete.Portal>
        <Autocomplete.Positioner />
      </Autocomplete.Portal>
    </Autocomplete.Root>
    <Field.Description data-testid="description">Help text</Field.Description>
  </Field.Root>
{:else if scenario === 'scroll-list'}
  <Autocomplete.Root {items} {mode} {openOnInputClick}>
    <Autocomplete.Input data-testid="input" />
    <Autocomplete.Portal>
      <Autocomplete.Positioner>
        <Autocomplete.Popup>
          <Autocomplete.List style={listStyle ?? 'max-height: 100px; overflow-y: auto;'}>
            {#snippet item(entry: string)}
              <Autocomplete.Item value={entry}>{entry}</Autocomplete.Item>
            {/snippet}
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{/if}
