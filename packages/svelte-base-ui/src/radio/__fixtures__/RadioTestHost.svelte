<script lang="ts">
  import { Radio } from '../index.js';
  import { RadioGroup } from '../../radio-group/index.js';
  import { Field } from '../../field/index.js';
  import { Form } from '../../form/index.js';

  export interface RadioTestHostProps {
    defaultValue?: string;
    disabled?: boolean;
    readOnly?: boolean;
    keepMounted?: boolean;
    onValueChange?: (value: string, details: any) => void;
    onFormSubmit?: (values: any) => void;
  }

  let {
    defaultValue,
    disabled = false,
    readOnly = false,
    keepMounted = false,
    onValueChange,
    onFormSubmit,
  }: RadioTestHostProps = $props();
</script>

<Form {onFormSubmit}>
  <Field.Root name="fruit">
    <Field.Label>Fruit</Field.Label>
    <RadioGroup {defaultValue} {disabled} {readOnly} {onValueChange}>
      <Radio.Root value="apple" data-testid="radio-apple">
        <Radio.Indicator {keepMounted} data-testid="ind-apple" />
      </Radio.Root>
      <Radio.Root value="banana" disabled={true} data-testid="radio-banana">
        <Radio.Indicator {keepMounted} data-testid="ind-banana" />
      </Radio.Root>
      <Radio.Root value="cherry" data-testid="radio-cherry">
        <Radio.Indicator {keepMounted} data-testid="ind-cherry" />
      </Radio.Root>
    </RadioGroup>
  </Field.Root>
  <button type="submit">Submit</button>
</Form>
