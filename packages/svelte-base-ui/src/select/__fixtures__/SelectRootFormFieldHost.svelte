<script lang="ts">
  import { Select } from '../index.js';
  import { Field } from '../../field/index.js';
  import { Form } from '../../form/index.js';

  let {
    mode = 'form-submit-object',
    onFormSubmit = undefined,
    validate = undefined,
    firstMounted = true,
    firstDisabled = false,
    id: idProp = 'first',
  }: {
    mode?:
      | 'form-submit-object'
      | 'form-native-validation'
      | 'form-clear-external-errors'
      | 'form-revalidate-after-submit'
      | 'field-basic'
      | 'field-filled-default'
      | 'field-filled-empty-string'
      | 'field-filled-empty-object'
      | 'field-filled-multiple'
      | 'field-filled-multiple-empty-default'
      | 'field-focused-no-blur'
      | 'field-popup-blur'
      | 'field-validate'
      | 'field-validate-raw'
      | 'field-validate-on-submit'
      | 'field-validate-on-change'
      | 'field-revalidate-external'
      | 'field-validate-on-blur'
      | 'field-label-non-native'
      | 'select-label'
      | 'no-label-fallback'
      | 'select-label-id-change'
      | 'select-label-focus'
      | 'field-label-click'
      | 'field-label-explicit-id'
      | 'field-description';
    onFormSubmit?: ((values: Record<string, any>) => void) | undefined;
    validate?: ((value: unknown) => any) | undefined;
    firstMounted?: boolean;
    firstDisabled?: boolean;
    id?: string;
  } = $props();

  const countries = [
    { code: 'US', label: 'United States' },
    { code: 'CA', label: 'Canada' },
  ];

  const emptyObj = { id: 1, label: 'Empty option' };
  const nonEmptyObj = { id: 2, label: 'Option 1' };

  let externalVal = $state<string | null>('a');
</script>

{#if mode === 'form-submit-object'}
  <Form {onFormSubmit}>
    <Field.Root name="country">
      <Select.Root
        defaultValue={countries[0]}
        itemToStringLabel={(item) => item.label}
        itemToStringValue={(item) => item.code}
      >
        <Select.Trigger>
          <Select.Value />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              <Select.Item value={countries[0]}>United States</Select.Item>
              <Select.Item value={countries[1]}>Canada</Select.Item>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if mode === 'form-native-validation'}
  <Form>
    <Field.Root name="test" data-testid="field">
      <Select.Root required>
        <Select.Trigger data-testid="trigger">
          <Select.Value />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner />
        </Select.Portal>
      </Select.Root>
      <Field.Error match="valueMissing" data-testid="error">required</Field.Error>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if mode === 'form-clear-external-errors'}
  <Form errors={{ select: 'test' }}>
    <Field.Root name="select">
      <Select.Root>
        <Select.Trigger data-testid="trigger">
          <Select.Value />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              <Select.Item value="a">a</Select.Item>
              <Select.Item value="b">b</Select.Item>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      <Field.Error data-testid="error" />
    </Field.Root>
  </Form>
{:else if mode === 'form-revalidate-after-submit'}
  <Form>
    <Field.Root name="select">
      <Select.Root required>
        <Select.Trigger data-testid="trigger">
          <Select.Value />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              <Select.Item value="a">a</Select.Item>
              <Select.Item value="b">b</Select.Item>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      <Field.Error match="valueMissing" data-testid="error">required</Field.Error>
    </Field.Root>
    <button type="submit" data-testid="submit">Submit</button>
  </Form>
{:else if mode === 'field-basic'}
  <Field.Root>
    <Select.Root>
      <Select.Trigger data-testid="trigger" />
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="">Select</Select.Item>
            <Select.Item value="1">Option 1</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Field.Root>
{:else if mode === 'field-filled-default'}
  <Field.Root>
    <Select.Root defaultValue="1">
      <Select.Trigger data-testid="trigger" />
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="1">Option 1</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Field.Root>
{:else if mode === 'field-filled-empty-string'}
  <Field.Root>
    <Select.Root value="">
      <Select.Trigger data-testid="trigger" />
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="">Select</Select.Item>
            <Select.Item value="1">Option 1</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Field.Root>
{:else if mode === 'field-filled-empty-object'}
  <Field.Root>
    <Select.Root
      value={emptyObj}
      itemToStringLabel={(item) => item.label}
      itemToStringValue={() => ''}
    >
      <Select.Trigger data-testid="trigger" />
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value={emptyObj}>Empty option</Select.Item>
            <Select.Item value={nonEmptyObj}>Option 1</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Field.Root>
{:else if mode === 'field-filled-multiple'}
  <Field.Root>
    <Select.Root multiple>
      <Select.Trigger data-testid="trigger" />
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="">Select</Select.Item>
            <Select.Item value="1">Option 1</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Field.Root>
{:else if mode === 'field-filled-multiple-empty-default'}
  <Field.Root>
    <Select.Root multiple defaultValue={[]}>
      <Select.Trigger data-testid="trigger" />
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="">Select</Select.Item>
            <Select.Item value="1">Option 1</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Field.Root>
{:else if mode === 'field-focused-no-blur'}
  <Field.Root data-testid="field">
    {#if firstMounted}
      <Select.Root disabled={firstDisabled}>
        <Select.Trigger data-testid="first" />
      </Select.Root>
    {/if}
  </Field.Root>
{:else if mode === 'field-popup-blur'}
  <Field.Root validationMode="onBlur" {validate}>
    <Select.Root>
      <Select.Trigger data-testid="trigger" />
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="1">Option 1</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Field.Root>
  <button data-testid="outside">Outside</button>
{:else if mode === 'field-validate'}
  <Field.Root validationMode="onBlur" validate={() => 'error'}>
    <Select.Root>
      <Select.Trigger data-testid="trigger" />
      <Select.Portal>
        <Select.Positioner />
      </Select.Portal>
    </Select.Root>
  </Field.Root>
{:else if mode === 'field-validate-raw'}
  <Field.Root validationMode="onBlur" {validate}>
    <Select.Root
      defaultValue={countries[0]}
      itemToStringLabel={(item) => item.label}
      itemToStringValue={(item) => item.code}
    >
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner />
      </Select.Portal>
    </Select.Root>
  </Field.Root>
{:else if mode === 'field-validate-on-submit'}
  <Form>
    <Field.Root validate={(val) => (val === '2' ? 'error' : null)}>
      <Select.Root required>
        <Select.Trigger />
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              <Select.Item value="1">Option 1</Select.Item>
              <Select.Item value="2">Option 2</Select.Item>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if mode === 'field-validate-on-change'}
  <Field.Root validationMode="onChange" validate={(value) => (value === '1' ? 'error' : null)}>
    <Select.Root>
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="1">Option 1</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Field.Root>
{:else if mode === 'field-revalidate-external'}
  <Field.Root validationMode="onChange" {validate} name="flavor">
    <Select.Root bind:value={externalVal}>
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="a">Option A</Select.Item>
            <Select.Item value="b">Option B</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Field.Root>
  <button type="button" onclick={() => (externalVal = 'b')}>Select externally</button>
{:else if mode === 'field-validate-on-blur'}
  <Field.Root validationMode="onBlur" validate={(value) => (value === '1' ? 'error' : null)}>
    <Select.Root>
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="1">Option 1</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <Field.Error data-testid="error" />
  </Field.Root>
{:else if mode === 'field-label-non-native'}
  <Field.Root>
    <Select.Root>
      <Select.Trigger data-testid="trigger" />
      <Select.Portal>
        <Select.Positioner />
      </Select.Portal>
    </Select.Root>
    <Field.Label data-testid="label" nativeLabel={false}>
      {#snippet render(props)}<span {...props}></span>{/snippet}
    </Field.Label>
  </Field.Root>
{:else if mode === 'select-label'}
  <Select.Root>
    <Select.Label data-testid="label" />
    <Select.Trigger data-testid="trigger" />
    <Select.Portal>
      <Select.Positioner />
    </Select.Portal>
  </Select.Root>
{:else if mode === 'no-label-fallback'}
  <Select.Root>
    <Select.Trigger data-testid="trigger" aria-label="Font" />
    <Select.Portal>
      <Select.Positioner />
    </Select.Portal>
  </Select.Root>
{:else if mode === 'select-label-id-change'}
  <Select.Root id={idProp}>
    <Select.Label data-testid="label">Theme</Select.Label>
    <Select.Trigger data-testid="trigger" />
    <Select.Portal>
      <Select.Positioner />
    </Select.Portal>
  </Select.Root>
{:else if mode === 'select-label-focus'}
  <Select.Root>
    <Select.Label data-testid="label">Font</Select.Label>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="sans">Sans-serif</Select.Item>
          <Select.Item value="serif">Serif</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'field-label-click'}
  <Field.Root>
    <Field.Label data-testid="label">Font</Field.Label>
    <Select.Root>
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="sans">Sans-serif</Select.Item>
            <Select.Item value="serif">Serif</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Field.Root>
{:else if mode === 'field-label-explicit-id'}
  <Field.Root>
    <Field.Label data-testid="label">Font</Field.Label>
    <Select.Root>
      <Select.Trigger data-testid="trigger" id="x-id">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="sans">Sans-serif</Select.Item>
            <Select.Item value="serif">Serif</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Field.Root>
{:else if mode === 'field-description'}
  <Field.Root>
    <Select.Root>
      <Select.Trigger data-testid="trigger" aria-describedby="external-description" />
      <Select.Portal>
        <Select.Positioner />
      </Select.Portal>
    </Select.Root>
    <Field.Description data-testid="description" />
  </Field.Root>
{/if}
