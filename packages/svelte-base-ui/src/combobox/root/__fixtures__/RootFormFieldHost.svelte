<script lang="ts">
  import { Combobox } from '../../index.js';
  import { Autocomplete } from '../../../autocomplete/index.js';
  import { Field } from '../../../field/index.js';
  import { Form } from '../../../form/index.js';
  import { Input } from '../../../input/index.js';
  import RootIndexProbes from './RootIndexProbes.svelte';

  export type FormFieldScenario =
    | 'form-stringified'
    | 'form-obj-value-label'
    | 'form-obj-multi'
    | 'form-obj-fallback'
    | 'form-native-validation'
    | 'form-popup-input-error'
    | 'form-field-aware-input'
    | 'form-popup-field-aware-input'
    | 'form-clear-external-errors'
    | 'form-enter-no-highlight'
    | 'form-enter-highlighted'
    | 'field-disabled'
    | 'field-name'
    | 'field-label-trigger-id'
    | 'field-popup-no-validation-aria'
    | 'combobox-label-trigger-id'
    | 'combobox-label-focuses-trigger'
    | 'field-touched'
    | 'field-dirty'
    | 'field-dirty-multi-return'
    | 'field-dirty-obj-comparator'
    | 'field-dirty-multi-order'
    | 'field-filled'
    | 'field-already-filled'
    | 'field-focused'
    | 'field-focused-input-toggle'
    | 'field-focused-trigger-toggle'
    | 'field-popup-no-touched'
    | 'field-popup-blur-validate'
    | 'field-invalid'
    | 'field-valid'
    | 'field-validate'
    | 'field-validate-raw'
    | 'field-validation-onSubmit'
    | 'field-validation-onChange'
    | 'field-validation-onBlur'
    | 'field-label-non-native'
    | 'combobox-label-warns-input'
    | 'no-fallback-labelledby'
    | 'combobox-label-id-change'
    | 'field-description'
    | 'eq-match-obj'
    | 'eq-deselect-obj'
    | 'eq-item-first-arg'
    | 'eq-no-null-on-clear'
    | 'eq-async-no-undefined'
    | 'eq-async-controlled-popup'
    | 'hover-highlight'
    | 'loop-focus'
    | 'cov-cancel-open'
    | 'cov-close-after-clear'
    | 'cov-multi-inline-clear'
    | 'cov-multi-null-select'
    | 'cov-multi-null-closed'
    | 'cov-inline-unmatched'
    | 'cov-inline-matched'
    | 'cov-autocomplete-always-clear'
    | 'cov-omit-empty-groups'
    | 'cov-unmount-ignored-open'
    | 'cov-hidden-focus-external'
    | 'cov-hidden-focus-trigger'
    | 'cov-hidden-focus-unmount-input'
    | 'cov-hidden-focus-popup-input'
    | 'cov-hidden-focus-no-control'
    | 'cov-autofill-multi-ignored'
    | 'cov-autofill-single-unmatched'
    | 'cov-autocomplete-no-form'
    | 'cov-autocomplete-no-requestSubmit'
    | 'cov-autocomplete-popup-blur-validate';

  interface Props {
    scenario: FormFieldScenario;
    items?: any;
    countries?: any;
    value?: any;
    defaultValue?: any;
    inputValue?: string;
    highlightItemOnHover?: boolean;
    loopFocus?: boolean;
    firstMounted?: boolean;
    firstDisabled?: boolean;
    triggerDisabled?: boolean;
    triggerMounted?: boolean;
    rootId?: string;
    showInput?: boolean;
    onFormSubmit?: (values: Record<string, any>) => void;
    onSubmit?: (event: SubmitEvent) => void;
    validate?: (value: unknown) => any;
    onOpenChange?: (...args: any[]) => void;
    onOpenChangeComplete?: (open: boolean) => void;
    onValueChange?: (...args: any[]) => void;
    onInputValueChange?: (...args: any[]) => void;
    isItemEqualToValue?: (item: any, value: any) => boolean;
    onCaptureInputRef?: (el: HTMLInputElement | null) => void;
    onCaptureActions?: (actions: { close: () => void; unmount: () => void } | undefined) => void;
  }

  let {
    scenario,
    items,
    countries,
    value,
    defaultValue,
    inputValue,
    highlightItemOnHover = true,
    loopFocus = true,
    firstMounted = true,
    firstDisabled = false,
    triggerDisabled = false,
    triggerMounted = true,
    rootId = 'first',
    showInput = true,
    onFormSubmit,
    onSubmit,
    validate,
    onOpenChange,
    onOpenChangeComplete,
    onValueChange,
    onInputValueChange,
    isItemEqualToValue,
    onCaptureInputRef,
    onCaptureActions,
  }: Props = $props();

  let capturedHiddenInput = $state<HTMLInputElement | null | undefined>(null);
  $effect(() => {
    onCaptureInputRef?.(capturedHiddenInput ?? null);
  });

  let actionsRoot = $state<{ close: () => void; unmount: () => void } | undefined>(undefined);
  $effect(() => {
    onCaptureActions?.(actionsRoot);
  });

  // For eq-async-controlled-popup
  let asyncCountry = $state<any>(null);
  let asyncInputVal = $state('');
</script>

{#if scenario === 'form-stringified'}
  <Form {onFormSubmit}>
    <Field.Root name="country">
      <Combobox.Root
        {items}
        itemToStringLabel={(item: any) => item.label}
        itemToStringValue={(item: any) => item.code}
        {defaultValue}
      >
        <Combobox.Input />
        <Combobox.Portal>
          <Combobox.Positioner>
            <Combobox.Popup>
              <Combobox.List>
                {#snippet item(it: any)}
                  <Combobox.Item value={it}>{it.label}</Combobox.Item>
                {/snippet}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-obj-value-label'}
  <Combobox.Root
    name="country"
    {items}
    itemToStringLabel={(item: any) => item.label}
    {defaultValue}
  >
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(it: any)}
              <Combobox.Item value={it}>{it.label}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'form-obj-multi'}
  <Combobox.Root
    name="countries"
    {items}
    itemToStringLabel={(item: any) => item.label}
    multiple
    {defaultValue}
  >
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(it: any)}
              <Combobox.Item value={it}>{it.label}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'form-obj-fallback'}
  <Combobox.Root
    name="country"
    {items}
    itemToStringLabel={(item: any) => item.name}
    itemToStringValue={(item: any) => item.code}
    {defaultValue}
  >
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(it: any)}
              <Combobox.Item value={it}>{it.name}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'form-native-validation'}
  <Form>
    <Field.Root name="test" data-testid="field">
      <Combobox.Root required>
        <Combobox.Input data-testid="input" />
        <Combobox.Portal>
          <Combobox.Positioner />
        </Combobox.Portal>
      </Combobox.Root>
      <Field.Error match="valueMissing" data-testid="error">required</Field.Error>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-popup-input-error'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="combobox">
      <Combobox.Root required>
        <Combobox.Trigger data-testid="trigger">
          <Combobox.Value />
        </Combobox.Trigger>
        <Combobox.Portal>
          <Combobox.Positioner>
            <Combobox.Popup>
              <Combobox.Input>
                {#snippet render(props)}
                  <Input {...props} data-testid="input" />
                {/snippet}
              </Combobox.Input>
              <Combobox.List>
                <Combobox.Item value="a">a</Combobox.Item>
                <Combobox.Item value="b">b</Combobox.Item>
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
      <Field.Error match="valueMissing" data-testid="error">required</Field.Error>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-field-aware-input'}
  <Form {onFormSubmit}>
    <Field.Root name="country">
      <Combobox.Root items={['France', 'Germany']} required>
        <Combobox.Input>
          {#snippet render(props)}
            <Input {...props} data-testid="input" />
          {/snippet}
        </Combobox.Input>
        <Combobox.Portal>
          <Combobox.Positioner>
            <Combobox.Popup>
              <Combobox.List>
                {#snippet item(it: string)}
                  <Combobox.Item value={it}>{it}</Combobox.Item>
                {/snippet}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-popup-field-aware-input'}
  <Form {onFormSubmit}>
    <Field.Root name="country">
      <Combobox.Root items={['France', 'Germany']} required>
        <Combobox.Trigger>
          <Combobox.Value />
        </Combobox.Trigger>
        <Combobox.Portal>
          <Combobox.Positioner>
            <Combobox.Popup>
              <Combobox.Input>
                {#snippet render(props)}
                  <Input {...props} data-testid="input" />
                {/snippet}
              </Combobox.Input>
              <Combobox.List>
                {#snippet item(it: string)}
                  <Combobox.Item value={it}>{it}</Combobox.Item>
                {/snippet}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-clear-external-errors'}
  <Form errors={{ combobox: 'test' }}>
    <Field.Root name="combobox">
      <Combobox.Root>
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
{:else if scenario === 'form-enter-no-highlight'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="q">
      <Combobox.Root items={['apple', 'banana']} openOnInputClick>
        <Combobox.Input />
        <Combobox.Portal>
          <Combobox.Positioner>
            <Combobox.Popup>
              <Combobox.List>
                {#snippet item(it: string)}
                  <Combobox.Item value={it}>{it}</Combobox.Item>
                {/snippet}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-enter-highlighted'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="q">
      <Combobox.Root items={['alpha', 'beta']} openOnInputClick>
        <Combobox.Input />
        <Combobox.Portal>
          <Combobox.Positioner>
            <Combobox.Popup>
              <Combobox.List>
                {#snippet item(it: string)}
                  <Combobox.Item value={it}>{it}</Combobox.Item>
                {/snippet}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'field-disabled'}
  <Field.Root disabled>
    <Combobox.Root>
      <Combobox.Input data-testid="input" />
      <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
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
  </Field.Root>
{:else if scenario === 'field-name'}
  <Field.Root name="field-combobox">
    <Combobox.Root>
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
  </Field.Root>
{:else if scenario === 'field-label-trigger-id'}
  <Field.Root>
    <Field.Label data-testid="label">Search</Field.Label>
    <Combobox.Root>
      <Combobox.Trigger data-testid="trigger" id="x-id">Open</Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.Input />
            <Combobox.List>
              <Combobox.Item value="a">a</Combobox.Item>
              <Combobox.Item value="b">b</Combobox.Item>
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </Field.Root>
{:else if scenario === 'field-popup-no-validation-aria'}
  <Field.Root invalid>
    <Combobox.Root>
      <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.Input data-testid="input" />
            <Combobox.List>
              <Combobox.Item value="a">a</Combobox.Item>
              <Combobox.Item value="b">b</Combobox.Item>
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
    <Field.Description data-testid="description" />
    <Field.Error data-testid="error" match />
  </Field.Root>
{:else if scenario === 'combobox-label-trigger-id'}
  <Combobox.Root>
    <Combobox.Label data-testid="label">Search</Combobox.Label>
    <Combobox.Trigger data-testid="trigger" id="x-id">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input />
          <Combobox.List>
            <Combobox.Item value="a">a</Combobox.Item>
            <Combobox.Item value="b">b</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'combobox-label-focuses-trigger'}
  <Combobox.Root>
    <Combobox.Label data-testid="label">Search</Combobox.Label>
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input />
          <Combobox.List>
            <Combobox.Item value="a">a</Combobox.Item>
            <Combobox.Item value="b">b</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'field-touched' || scenario === 'field-dirty' || scenario === 'field-filled' || scenario === 'field-focused'}
  <Field.Root>
    <Combobox.Root>
      <Combobox.Input data-testid="input" />
      <Combobox.Trigger data-testid="trigger" />
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              <Combobox.Item value="">Select</Combobox.Item>
              <Combobox.Item value="1">Option 1</Combobox.Item>
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </Field.Root>
{:else if scenario === 'field-dirty-multi-return'}
  <Field.Root>
    <Combobox.Root multiple defaultOpen defaultValue={['a']}>
      <Combobox.Input data-testid="input" />
      <Combobox.Trigger data-testid="trigger" />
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
  </Field.Root>
{:else if scenario === 'field-dirty-obj-comparator'}
  <Field.Root>
    <Combobox.Root
      multiple
      defaultOpen
      {items}
      {defaultValue}
      itemToStringLabel={(item: any) => item.label}
      itemToStringValue={(item: any) => item.id}
      isItemEqualToValue={(item: any, val: any) => item.id === val.id}
    >
      <Combobox.Trigger data-testid="trigger" />
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              {#snippet item(it: any)}
                <Combobox.Item value={it}>{it.label}</Combobox.Item>
              {/snippet}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </Field.Root>
{:else if scenario === 'field-dirty-multi-order'}
  <Field.Root>
    <Combobox.Root multiple defaultOpen defaultValue={['a', 'b']}>
      <Combobox.Trigger data-testid="trigger" />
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
  </Field.Root>
{:else if scenario === 'field-already-filled'}
  <Field.Root>
    <Combobox.Root defaultValue="1">
      <Combobox.Input data-testid="input" />
      <Combobox.Trigger data-testid="trigger" />
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              <Combobox.Item value="1">Option 1</Combobox.Item>
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </Field.Root>
{:else if scenario === 'field-focused-input-toggle'}
  <Field.Root data-testid="field">
    {#if firstMounted}
      <Combobox.Root disabled={firstDisabled}>
        <Combobox.Input data-testid="first" />
      </Combobox.Root>
    {/if}
  </Field.Root>
{:else if scenario === 'field-focused-trigger-toggle'}
  <Field.Root data-testid="field">
    <Combobox.Root disabled={triggerDisabled}>
      {#if triggerMounted}
        <Combobox.Trigger data-testid="trigger" />
      {/if}
    </Combobox.Root>
  </Field.Root>
{:else if scenario === 'field-popup-no-touched' || scenario === 'field-popup-blur-validate'}
  <Field.Root validationMode="onBlur" {validate}>
    <Combobox.Root>
      <Combobox.Trigger data-testid="trigger" />
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              <Combobox.Item value="1">Option 1</Combobox.Item>
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </Field.Root>
  <button type="button" data-testid="outside">Outside</button>
{:else if scenario === 'field-invalid'}
  <Field.Root invalid>
    <Combobox.Root>
      <Combobox.Input data-testid="input" />
      <Combobox.Trigger data-testid="trigger" />
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              <Combobox.Item value="1">Option 1</Combobox.Item>
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </Field.Root>
{:else if scenario === 'field-valid'}
  <Field.Root validationMode="onBlur">
    <Combobox.Root>
      <Combobox.Input data-testid="input" required />
      <Combobox.Trigger data-testid="trigger" />
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              <Combobox.Item value="1">Option 1</Combobox.Item>
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </Field.Root>
{:else if scenario === 'field-validate'}
  <Field.Root validationMode="onBlur" validate={() => 'error'}>
    <Combobox.Root>
      <Combobox.Input data-testid="input" />
      <Combobox.Portal>
        <Combobox.Positioner />
      </Combobox.Portal>
    </Combobox.Root>
  </Field.Root>
{:else if scenario === 'field-validate-raw'}
  <Field.Root validationMode="onBlur" {validate}>
    <Combobox.Root
      {items}
      {defaultValue}
      itemToStringLabel={(item: any) => item.label}
      itemToStringValue={(item: any) => item.code}
    >
      <Combobox.Input data-testid="input" />
      <Combobox.Portal>
        <Combobox.Positioner />
      </Combobox.Portal>
    </Combobox.Root>
  </Field.Root>
{:else if scenario === 'field-validation-onSubmit'}
  <Form>
    <Field.Root validate={(val) => (val === 'a' ? 'error' : null)}>
      <Combobox.Root required>
        <Combobox.Input data-testid="input" />
        <Combobox.Clear data-testid="clear" keepMounted />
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
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'field-validation-onChange'}
  <Field.Root validationMode="onChange" validate={(val) => (val === '1' ? 'error' : null)}>
    <Combobox.Root>
      <Combobox.Input data-testid="input" />
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              <Combobox.Item value="1">Option 1</Combobox.Item>
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </Field.Root>
{:else if scenario === 'field-validation-onBlur'}
  <Field.Root validationMode="onBlur" validate={(val) => (val === '1' ? 'error' : null)}>
    <Combobox.Root>
      <Combobox.Input data-testid="input" />
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              <Combobox.Item value="1">Option 1</Combobox.Item>
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
    <Field.Error data-testid="error" />
  </Field.Root>
{:else if scenario === 'field-label-non-native'}
  <Field.Root>
    <Combobox.Root>
      <Combobox.Input data-testid="input" />
      <Combobox.Portal>
        <Combobox.Positioner />
      </Combobox.Portal>
    </Combobox.Root>
    <Field.Label data-testid="label" nativeLabel={false}>
      {#snippet render(props)}
        <span {...props}></span>
      {/snippet}
    </Field.Label>
  </Field.Root>
{:else if scenario === 'combobox-label-warns-input'}
  <Combobox.Root>
    <Combobox.Label data-testid="label" />
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner />
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'no-fallback-labelledby'}
  <Combobox.Root>
    <Combobox.Input data-testid="input" aria-label="Search" />
    <Combobox.Portal>
      <Combobox.Positioner />
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'combobox-label-id-change'}
  <Combobox.Root id={rootId}>
    <Combobox.Label data-testid="label">Food</Combobox.Label>
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input />
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'field-description'}
  <Field.Root>
    <Combobox.Root>
      <Combobox.Input data-testid="input" aria-describedby="external-description" />
      <Combobox.Portal>
        <Combobox.Positioner />
      </Combobox.Portal>
    </Combobox.Root>
    <Field.Description data-testid="description" />
  </Field.Root>
{:else if scenario === 'eq-match-obj'}
  <Combobox.Root
    {items}
    bind:value={() => value, () => {}}
    itemToStringLabel={(item: any) => item.name}
    itemToStringValue={(item: any) => String(item.id)}
    isItemEqualToValue={(item: any, val: any) => item.id === val.id}
    defaultOpen
  >
    <Combobox.Input data-testid="input" />
    <span data-testid="value">
      <Combobox.Value />
    </span>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(it: any)}
              <Combobox.Item value={it}>{it.name}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'eq-deselect-obj'}
  <Combobox.Root
    {items}
    {defaultValue}
    itemToStringLabel={(item: any) => item.name}
    itemToStringValue={(item: any) => String(item.id)}
    isItemEqualToValue={(item: any, val: any) => item.id === val.id}
    defaultOpen
    multiple
  >
    <Combobox.Input data-testid="input" />
    <span data-testid="value">
      <Combobox.Value />
    </span>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(it: any)}
              <Combobox.Item value={it}>{it.name}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'eq-item-first-arg'}
  <Combobox.Root
    {items}
    {defaultValue}
    itemToStringLabel={(item: any) => item.name}
    itemToStringValue={(item: any) => String(item.id)}
    isItemEqualToValue={(item: any, val: any) =>
      item.id === val.id && item.source === 'item' && val.source === 'selected'}
    defaultOpen
    multiple
  >
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(it: any)}
              <Combobox.Item value={it}>{it.name}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'eq-no-null-on-clear'}
  <Combobox.Root
    {items}
    {defaultValue}
    itemToStringLabel={(item: any) => item.name}
    itemToStringValue={(item: any) => String(item.id)}
    {isItemEqualToValue}
    bind:inputRef={capturedHiddenInput}
  >
    <Combobox.Trigger>
      <Combobox.Value />
    </Combobox.Trigger>
    <Combobox.Clear data-testid="clear" keepMounted />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(it: any)}
              <Combobox.Item value={it}>{it.name}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'eq-async-no-undefined'}
  <Combobox.Root
    {items}
    bind:value={() => value, () => {}}
    bind:inputValue={() => inputValue ?? '', () => {}}
    {onInputValueChange}
    {onValueChange}
    itemToStringLabel={(item: any) => item.label}
    {isItemEqualToValue}
    filter={null}
  >
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(it: any)}
              <Combobox.Item value={it}>{it.label}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'eq-async-controlled-popup'}
  <Combobox.Root
    items={countries}
    filter={null}
    bind:value={() => asyncCountry, () => {}}
    bind:inputValue={() => asyncInputVal, () => {}}
    onInputValueChange={(next) => {
      asyncInputVal = next;
    }}
    isItemEqualToValue={(item: any, selected: any) => item?.code === selected?.code}
    onValueChange={(val: any) => {
      if (asyncCountry?.code === val?.code) {
        asyncCountry = null;
      } else {
        asyncCountry = val;
      }
    }}
  >
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input />
          <Combobox.Empty data-testid="empty">No countries found.</Combobox.Empty>
          <Combobox.List>
            {#snippet item(it: any)}
              <Combobox.Item value={it}>{it.label}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'hover-highlight'}
  <Combobox.Root items={['apple', 'banana', 'cherry']} {highlightItemOnHover}>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'loop-focus'}
  <Combobox.Root items={['apple', 'banana', 'cherry']} {loopFocus}>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'cov-cancel-open'}
  <Combobox.Root {onOpenChange}>
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List />
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'cov-close-after-clear'}
  <Combobox.Root defaultOpen items={['apple']}>
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'cov-multi-inline-clear'}
  <Combobox.Root multiple inline bind:open={() => true, () => {}} items={['apple']}>
    <Combobox.Input data-testid="inline-input" />
    <Combobox.Trigger>Toggle</Combobox.Trigger>
    <Combobox.List>
      {#snippet item(it: string)}
        <Combobox.Item value={it}>{it}</Combobox.Item>
      {/snippet}
    </Combobox.List>
  </Combobox.Root>
{:else if scenario === 'cov-multi-null-select'}
  <Combobox.Root multiple bind:value={() => null as never, () => {}} defaultOpen {onValueChange}>
    <Combobox.Input />
    <Combobox.List>
      <Combobox.Item value="apple">apple</Combobox.Item>
    </Combobox.List>
  </Combobox.Root>
{:else if scenario === 'cov-multi-null-closed'}
  <Combobox.Root multiple bind:value={() => null as never, () => {}} items={['apple']}>
    <Combobox.Input />
    <RootIndexProbes which="selected" />
  </Combobox.Root>
{:else if scenario === 'cov-inline-unmatched'}
  <Combobox.Root inline bind:open={() => true, () => {}} defaultValue="missing" items={['apple']}>
    <Combobox.Input />
    <RootIndexProbes which="selected" />
    <Combobox.List>
      {#snippet item(it: string)}
        <Combobox.Item value={it}>{it}</Combobox.Item>
      {/snippet}
    </Combobox.List>
  </Combobox.Root>
{:else if scenario === 'cov-inline-matched'}
  <Combobox.Root inline bind:open={() => true, () => {}} defaultValue="apple" items={['apple']}>
    <Combobox.Input />
    <RootIndexProbes which="selected" />
    <Combobox.List>
      {#snippet item(it: string)}
        <Combobox.Item value={it}>{it}</Combobox.Item>
      {/snippet}
    </Combobox.List>
  </Combobox.Root>
{:else if scenario === 'cov-autocomplete-always-clear'}
  <Autocomplete.Root defaultOpen autoHighlight="always" items={['apple']}>
    <Autocomplete.Input />
    <Autocomplete.List>
      {#snippet item(it: string)}
        <Autocomplete.Item value={it}>{it}</Autocomplete.Item>
      {/snippet}
    </Autocomplete.List>
  </Autocomplete.Root>
{:else if scenario === 'cov-omit-empty-groups'}
  <Combobox.Root defaultOpen {items}>
    <Combobox.Input />
    <Combobox.List>
      {#snippet item(group: any)}
        <Combobox.Group items={group.items}>
          <Combobox.GroupLabel>{group.value}</Combobox.GroupLabel>
          <Combobox.Collection>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.Collection>
        </Combobox.Group>
      {/snippet}
    </Combobox.List>
  </Combobox.Root>
{:else if scenario === 'cov-unmount-ignored-open'}
  <Combobox.Root bind:this={actionsRoot} defaultOpen {onOpenChangeComplete}>
    <Combobox.Input />
  </Combobox.Root>
{:else if scenario === 'cov-hidden-focus-external'}
  <Combobox.Root>
    <Combobox.Input data-testid="visible-input" />
  </Combobox.Root>
{:else if scenario === 'cov-hidden-focus-trigger'}
  <Combobox.Root>
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
  </Combobox.Root>
{:else if scenario === 'cov-hidden-focus-unmount-input'}
  <Combobox.Root>
    {#if showInput}
      <Combobox.Input />
    {:else}
      <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    {/if}
  </Combobox.Root>
{:else if scenario === 'cov-hidden-focus-popup-input'}
  <Combobox.Root defaultOpen>
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input />
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'cov-hidden-focus-no-control'}
  <Combobox.Root />
{:else if scenario === 'cov-autofill-multi-ignored'}
  <Combobox.Root multiple items={['apple']} {onValueChange}>
    <Combobox.Input data-testid="visible-input" />
  </Combobox.Root>
{:else if scenario === 'cov-autofill-single-unmatched'}
  <Combobox.Root name="fruit" items={['apple']} {onValueChange}>
    <Combobox.Input />
  </Combobox.Root>
{:else if scenario === 'cov-autocomplete-no-form'}
  <Autocomplete.Root defaultOpen submitOnItemClick>
    <Autocomplete.Input />
    <Autocomplete.Portal>
      <Autocomplete.Positioner>
        <Autocomplete.Popup>
          <Autocomplete.List>
            <Autocomplete.Item value="apple">apple</Autocomplete.Item>
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{:else if scenario === 'cov-autocomplete-no-requestSubmit'}
  <form aria-label="search">
    <Autocomplete.Root defaultOpen submitOnItemClick>
      <Autocomplete.Input />
      <Autocomplete.Portal>
        <Autocomplete.Positioner>
          <Autocomplete.Popup>
            <Autocomplete.List>
              <Autocomplete.Item value="apple">apple</Autocomplete.Item>
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  </form>
{:else if scenario === 'cov-autocomplete-popup-blur-validate'}
  <Field.Root validationMode="onBlur" {validate}>
    <Autocomplete.Root defaultOpen defaultValue="query">
      <Autocomplete.Trigger>Open</Autocomplete.Trigger>
      <Autocomplete.Portal>
        <Autocomplete.Positioner>
          <Autocomplete.Popup>
            <Autocomplete.Input />
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  </Field.Root>
{/if}
