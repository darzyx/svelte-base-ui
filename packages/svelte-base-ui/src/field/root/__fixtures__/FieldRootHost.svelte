<script lang="ts">
  import { Checkbox } from '../../../checkbox/index.js';
  import { CheckboxGroup } from '../../../checkbox-group/index.js';
  import { Field } from '../../index.js';
  import { Form } from '../../../form/index.js';
  import { NumberField } from '../../../number-field/index.js';
  import { Radio } from '../../../radio/index.js';
  import { RadioGroup } from '../../../radio-group/index.js';
  import { Select } from '../../../select/index.js';

  let {
    scenario,
    swapped = false,
    multi = true,
    onInputRef,
    onValidateResult,
  }: {
    scenario:
      | 'replace-control-label'
      | 'drop-stale-explicit-id'
      | 'checkbox-group-replaced'
      | 'control-id-changes'
      | 'control-id-removed'
      | 'ssr-no-label'
      | 'ssr-toggle-checkbox-select'
      | 'ssr-remove-label'
      | 'disabled-hooks'
      | 'disabled-explicit-invalid'
      | 'disabled-form-error'
      | 'style-touched'
      | 'style-dirty'
      | 'style-dirty-numberfield'
      | 'style-dirty-select'
      | 'style-dirty-radiogroup'
      | 'remount-null-to-text'
      | 'remount-controlled-baseline'
      | 'remount-swapped-baseline'
      | 'style-filled'
      | 'style-filled-external'
      | 'style-focused'
      | 'default-value-ref'
      | 'prop-dirty'
      | 'prop-dirty-required'
      | 'prop-dirty-false'
      | 'prop-touched'
      | 'prop-touched-false'
      | 'actions-validate-required'
      | 'actions-validate-logical'
      | 'actions-validate-current';
    swapped?: boolean;
    multi?: boolean;
    onInputRef?: (el: HTMLInputElement | null | undefined) => void;
    onValidateResult?: (value: unknown) => any;
  } = $props();

  let showB = $state(false);
  let controlId = $state<string | undefined>('control-a');
  let showSelect = $state(false);
  let showLabel = $state(true);
  let selectValue = $state<string | null>(null);
  let radioValue = $state<string | null>(null);
  let swappedInternal = $state(false);
  let controlledVal = $state('a');
  let mounted = $state(true);
  let externalVal = $state('');
  let inputRef = $state<HTMLInputElement | null | undefined>(null);
  let fieldInstance = $state<{ validate: () => void } | null>(null);

  $effect(() => {
    onInputRef?.(inputRef);
  });
</script>

{#if scenario === 'replace-control-label'}
  <Field.Root>
    <Field.Label>Label</Field.Label>
    {#if showB}
      <Field.Control id="control-b" />
    {:else}
      <Field.Control id="control-a" />
    {/if}
  </Field.Root>
  <button type="button" onclick={() => (showB = true)}>Toggle</button>
{:else if scenario === 'drop-stale-explicit-id'}
  <Field.Root>
    <Field.Label>Label</Field.Label>
    {#if swapped}
      <Field.Control data-testid="control" />
    {:else}
      <Field.Control id="control" data-testid="control" />
    {/if}
  </Field.Root>
{:else if scenario === 'checkbox-group-replaced'}
  <Field.Root>
    <Field.Label>Answer</Field.Label>
    {#if multi}
      <CheckboxGroup allValues={['a']}>
        <Checkbox.Root value="a" />
      </CheckboxGroup>
    {:else}
      <Field.Control data-testid="control" />
    {/if}
  </Field.Root>
{:else if scenario === 'control-id-changes'}
  <Field.Root>
    <Field.Label>Label</Field.Label>
    <Field.Control id={controlId} />
  </Field.Root>
  <button type="button" onclick={() => (controlId = 'control-b')}>Change</button>
{:else if scenario === 'control-id-removed'}
  <Field.Root>
    <Field.Label>Label</Field.Label>
    <Field.Control id={controlId} />
  </Field.Root>
  <button type="button" onclick={() => (controlId = undefined)}>Clear</button>
{:else if scenario === 'ssr-no-label'}
  <Field.Root>
    <Select.Root>
      <Select.Trigger data-testid="trigger">
        <Select.Value placeholder="Pick one" />
      </Select.Trigger>
    </Select.Root>
  </Field.Root>
{:else if scenario === 'ssr-toggle-checkbox-select'}
  <Field.Root>
    <Field.Label nativeLabel={false} data-testid="label">
      {#snippet render(props)}
        <div {...props}>Label</div>
      {/snippet}
    </Field.Label>
    {#if showSelect}
      <Select.Root>
        <Select.Trigger data-testid="trigger">
          <Select.Value placeholder="Pick one" />
        </Select.Trigger>
      </Select.Root>
    {:else}
      <Checkbox.Root data-testid="checkbox" />
    {/if}
  </Field.Root>
  <button type="button" onclick={() => (showSelect = !showSelect)}>Toggle</button>
{:else if scenario === 'ssr-remove-label'}
  <Field.Root>
    {#if showLabel}
      <Field.Label nativeLabel={false} data-testid="label">
        {#snippet render(props)}
          <div {...props}>Label</div>
        {/snippet}
      </Field.Label>
    {/if}
    <Select.Root>
      <Select.Trigger data-testid="trigger">
        <Select.Value placeholder="Pick one" />
      </Select.Trigger>
    </Select.Root>
  </Field.Root>
  <button type="button" onclick={() => (showLabel = false)}>Remove Label</button>
{:else if scenario === 'disabled-hooks'}
  <Field.Root data-testid="field" disabled>
    <Field.Control data-testid="control" />
    <Field.Label data-testid="label" />
    <Field.Description data-testid="message" />
  </Field.Root>
{:else if scenario === 'disabled-explicit-invalid'}
  <Field.Root data-testid="field" disabled invalid>
    <Field.Control data-testid="control" />
    <Field.Label data-testid="label" />
    <Field.Description data-testid="description" />
  </Field.Root>
{:else if scenario === 'disabled-form-error'}
  <Form errors={{ name: 'Server error' }}>
    <Field.Root name="name" disabled>
      <Field.Control data-testid="control" />
    </Field.Root>
  </Form>
{:else if scenario === 'style-touched' || scenario === 'style-dirty' || scenario === 'style-filled' || scenario === 'style-focused'}
  <Field.Root data-testid="root">
    <Field.Control data-testid="control" />
    <Field.Label data-testid="label" />
    <Field.Description data-testid="description" />
    <Field.Error data-testid="error" />
  </Field.Root>
{:else if scenario === 'style-dirty-numberfield'}
  <Field.Root data-testid="root">
    <NumberField.Root>
      <NumberField.Input data-testid="control" />
    </NumberField.Root>
  </Field.Root>
{:else if scenario === 'style-dirty-select'}
  <div>
    <Field.Root data-testid="root">
      <Select.Root value={selectValue} onValueChange={(v) => (selectValue = v as string | null)}>
        <Select.Trigger />
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              <Select.Item value="a">A</Select.Item>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </Field.Root>
    <button type="button" onclick={() => (selectValue = 'a')}>set</button>
    <button type="button" onclick={() => (selectValue = null)}>clear</button>
  </div>
{:else if scenario === 'style-dirty-radiogroup'}
  <div>
    <Field.Root data-testid="root">
      <RadioGroup value={radioValue} onValueChange={(next) => (radioValue = next as string | null)}>
        <Radio.Root value="a" />
        <Radio.Root value="b" />
      </RadioGroup>
    </Field.Root>
    <button type="button" onclick={() => (radioValue = 'a')}>a</button>
    <button type="button" onclick={() => (radioValue = 'b')}>b</button>
  </div>
{:else if scenario === 'remount-null-to-text'}
  <div>
    <Field.Root data-testid="root">
      {#if swappedInternal}
        <Field.Control data-testid="control" defaultValue="" />
      {:else}
        <NumberField.Root>
          <NumberField.Input />
        </NumberField.Root>
      {/if}
    </Field.Root>
    <button type="button" onclick={() => (swappedInternal = true)}>swap</button>
  </div>
{:else if scenario === 'remount-controlled-baseline'}
  <div>
    <Field.Root data-testid="root">
      {#if mounted}
        <Field.Control
          data-testid="control"
          value={controlledVal}
          onValueChange={(v) => (controlledVal = v)}
        />
      {/if}
    </Field.Root>
    <button type="button" onclick={() => (mounted = !mounted)}>toggle</button>
  </div>
{:else if scenario === 'remount-swapped-baseline'}
  <div>
    <Field.Root data-testid="root">
      {#if swappedInternal}
        <Field.Control data-testid="control" defaultValue="x" />
      {:else}
        <Field.Control defaultValue="a" />
      {/if}
    </Field.Root>
    <button type="button" onclick={() => (swappedInternal = true)}>swap</button>
  </div>
{:else if scenario === 'style-filled-external'}
  <div>
    <Field.Root>
      <Field.Control
        value={externalVal}
        oninput={(event) => (externalVal = event.currentTarget.value)}
      />
    </Field.Root>
    <button type="button" onclick={() => (externalVal = 'test')}>change</button>
    <button type="button" onclick={() => (externalVal = '')}>reset</button>
  </div>
{:else if scenario === 'default-value-ref'}
  <Field.Root>
    <Field.Control bind:ref={inputRef} defaultValue="foo" data-testid="input" />
  </Field.Root>
{:else if scenario === 'prop-dirty'}
  <Field.Root data-testid="root" dirty>
    <Field.Control data-testid="control" />
    <Field.Label data-testid="label" />
    <Field.Description data-testid="description" />
    <Field.Error data-testid="error" />
  </Field.Root>
{:else if scenario === 'prop-dirty-required'}
  <Field.Root dirty validationMode="onBlur">
    <Field.Control data-testid="control" required />
    <Field.Error data-testid="error" />
  </Field.Root>
{:else if scenario === 'prop-dirty-false'}
  <Field.Root data-testid="root" dirty={false}>
    <Field.Control />
  </Field.Root>
{:else if scenario === 'prop-touched'}
  <Field.Root data-testid="root" touched>
    <Field.Control data-testid="control" />
    <Field.Label data-testid="label" />
    <Field.Description data-testid="description" />
    <Field.Error data-testid="error" />
  </Field.Root>
{:else if scenario === 'prop-touched-false'}
  <Field.Root data-testid="root" touched={false}>
    <Field.Control />
  </Field.Root>
{:else if scenario === 'actions-validate-required'}
  <div>
    <Field.Root bind:this={fieldInstance} name="username">
      <Field.Control defaultValue="" required />
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="button" onclick={() => fieldInstance?.validate()}>validate</button>
  </div>
{:else if scenario === 'actions-validate-logical'}
  <div>
    <Field.Root bind:this={fieldInstance} validate={() => 'Logical field error'}>
      <Field.Error />
    </Field.Root>
    <button type="button" onclick={() => fieldInstance?.validate()}>validate</button>
  </div>
{:else if scenario === 'actions-validate-current'}
  <div>
    <Field.Root bind:this={fieldInstance} validate={onValidateResult}>
      <Field.Control />
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="button" onclick={() => fieldInstance?.validate()}>validate</button>
  </div>
{/if}
