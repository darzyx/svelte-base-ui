<script lang="ts">
  import { Checkbox } from '../../../checkbox/index.js';
  import { CheckboxGroup } from '../../../checkbox-group/index.js';
  import { Field } from '../../../field/index.js';
  import { Fieldset } from '../../index.js';
  import { RadioGroup } from '../../../radio-group/index.js';
  import { Slider } from '../../../slider/index.js';

  let {
    scenario,
  }: {
    scenario:
      | 'native-disabled'
      | 'nested-ancestor-disabled'
      | 'nested-disabled-precedence'
      | 'rendered-base-ui-roots';
  } = $props();

  let outerDisabled = $state(false);
  let innerDisabled = $state(true);
</script>

{#if scenario === 'native-disabled'}
  <Fieldset.Root disabled data-testid="fieldset">
    <input />
  </Fieldset.Root>
{:else if scenario === 'nested-ancestor-disabled'}
  <Fieldset.Root disabled>
    <Fieldset.Root>
      <Field.Root>
        <Field.Control data-testid="control" />
      </Field.Root>
    </Fieldset.Root>
  </Fieldset.Root>
{:else if scenario === 'nested-disabled-precedence'}
  <Fieldset.Root disabled={outerDisabled}>
    <Fieldset.Root disabled={innerDisabled}>
      <Field.Root data-testid="root">
        <Field.Control data-testid="control" />
      </Field.Root>
    </Fieldset.Root>
  </Fieldset.Root>
  <button type="button" onclick={() => (outerDisabled = true)}>Disable outer</button>
  <button type="button" onclick={() => (innerDisabled = false)}>Enable inner</button>
  <button type="button" onclick={() => (outerDisabled = false)}>Enable outer</button>
{:else if scenario === 'rendered-base-ui-roots'}
  <div>
    <Fieldset.Root disabled>
      {#snippet render(props)}
        <RadioGroup {...props} data-testid="radio-group" />
      {/snippet}
    </Fieldset.Root>
    <Fieldset.Root disabled>
      {#snippet render(props)}
        <CheckboxGroup {...props}>
          <Checkbox.Root name="apple" data-testid="checkbox" />
        </CheckboxGroup>
      {/snippet}
    </Fieldset.Root>
    <Fieldset.Root disabled>
      {#snippet render(props)}
        <Slider.Root {...props} defaultValue={50}>
          <Slider.Control data-testid="slider-control">
            <Slider.Track>
              <Slider.Thumb />
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
      {/snippet}
    </Fieldset.Root>
  </div>
{/if}
