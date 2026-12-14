<script lang="ts">
  import { Checkbox } from '../index.js';
  import { CheckboxGroup } from '../../checkbox-group/index.js';
  import { Field } from '../../field/index.js';
  import { Form } from '../../form/index.js';

  export interface CheckboxTestHostProps {
    mode?: 'single' | 'group' | 'parent' | 'form-enter' | 'locked';
    defaultChecked?: boolean;
    indeterminate?: boolean;
    readOnly?: boolean;
    disabled?: boolean;
    keepMounted?: boolean;
    uncheckedValue?: string;
    onCheckedChange?: (checked: boolean, details: any) => void;
    onValueChange?: (value: string[], details: any) => void;
    onFormSubmit?: (values: any) => void;
    defaultGroupValue?: string[];
  }

  let {
    mode = 'single',
    defaultChecked = false,
    indeterminate = false,
    readOnly = false,
    disabled = false,
    keepMounted = false,
    uncheckedValue,
    onCheckedChange,
    onValueChange,
    onFormSubmit,
    defaultGroupValue = [],
  }: CheckboxTestHostProps = $props();

  let locked = $state(false);
</script>

{#if mode === 'single'}
  <Checkbox.Root
    {defaultChecked}
    {indeterminate}
    {readOnly}
    {disabled}
    name="agree"
    {uncheckedValue}
    {onCheckedChange}
  >
    <Checkbox.Indicator {keepMounted} data-testid="indicator">✓</Checkbox.Indicator>
  </Checkbox.Root>
{:else if mode === 'locked'}
  <Checkbox.Root bind:checked={() => locked, () => {}} name="locked">
    <Checkbox.Indicator data-testid="indicator">✓</Checkbox.Indicator>
  </Checkbox.Root>
{:else if mode === 'group'}
  <Field.Root name="toppings">
    <Field.Label>Toppings</Field.Label>
    <CheckboxGroup defaultValue={defaultGroupValue} {onValueChange}>
      <Field.Item>
        <Checkbox.Root value="a" data-testid="cb-a">
          <Checkbox.Indicator>✓</Checkbox.Indicator>
        </Checkbox.Root>
      </Field.Item>
      <Field.Item disabled={true}>
        <Checkbox.Root value="b" data-testid="cb-b">
          <Checkbox.Indicator>✓</Checkbox.Indicator>
        </Checkbox.Root>
      </Field.Item>
      <Field.Item>
        <Checkbox.Root value="c" data-testid="cb-c">
          <Checkbox.Indicator>✓</Checkbox.Indicator>
        </Checkbox.Root>
      </Field.Item>
    </CheckboxGroup>
  </Field.Root>
{:else if mode === 'parent'}
  <CheckboxGroup
    allValues={['a', 'b', 'c']}
    defaultValue={defaultGroupValue}
    {onValueChange}
  >
    <Checkbox.Root parent data-testid="parent-cb">
      <Checkbox.Indicator data-testid="parent-ind">✓</Checkbox.Indicator>
    </Checkbox.Root>
    <Checkbox.Root value="a" id="child-a" data-testid="cb-a" />
    <Checkbox.Root value="b" id="child-b" disabled={true} data-testid="cb-b" />
    <Checkbox.Root value="c" id="child-c" data-testid="cb-c" />
  </CheckboxGroup>
{:else if mode === 'form-enter'}
  <Form {onFormSubmit}>
    <Field.Root name="terms">
      <Checkbox.Root data-testid="cb-enter" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{/if}
