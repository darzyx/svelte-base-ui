<script lang="ts">
  import { Checkbox } from '../../../checkbox/index.js';
  import { CheckboxGroup } from '../../../checkbox-group/index.js';
  import { Field, type FieldItemState } from '../../index.js';
  import { Radio } from '../../../radio/index.js';
  import { RadioGroup } from '../../../radio-group/index.js';

  let {
    scenario,
    onRenderState,
    onValueChange,
  }: {
    scenario: 'disabled-state' | 'disabled-checkbox' | 'disabled-radio' | 'parent-checkbox-label';
    onRenderState?: (state: FieldItemState) => void;
    onValueChange?: (value: any) => void;
  } = $props();
</script>

{#if scenario === 'disabled-state'}
  <Field.Root>
    <Field.Item disabled data-testid="item">
      {#snippet render(props, state)}
        {@const _ = onRenderState?.(state)}
        <div {...props}></div>
      {/snippet}
    </Field.Item>
  </Field.Root>
{:else if scenario === 'disabled-checkbox'}
  <Field.Root name="apple">
    <CheckboxGroup defaultValue={[]} {onValueChange}>
      <Field.Item disabled>
        <Checkbox.Root value="fuji-apple" />
      </Field.Item>
      <Field.Item>
        <Checkbox.Root value="gala-apple" />
      </Field.Item>
    </CheckboxGroup>
  </Field.Root>
{:else if scenario === 'disabled-radio'}
  <Field.Root name="apple">
    <RadioGroup defaultValue="" {onValueChange}>
      <Field.Item disabled>
        <Radio.Root value="fuji-apple" />
      </Field.Item>
      <Field.Item>
        <Radio.Root value="gala-apple" />
      </Field.Item>
    </RadioGroup>
  </Field.Root>
{:else if scenario === 'parent-checkbox-label'}
  <Field.Root>
    <CheckboxGroup allValues={['a', 'b']}>
      <Field.Item>
        <Field.Label>
          <Checkbox.Root parent data-testid="parent" />
          Toggle all
        </Field.Label>
      </Field.Item>
      <Checkbox.Root value="a" data-testid="a" />
      <Checkbox.Root value="b" data-testid="b" />
    </CheckboxGroup>
  </Field.Root>
{/if}
