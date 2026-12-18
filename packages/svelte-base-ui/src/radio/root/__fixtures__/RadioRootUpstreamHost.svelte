<script lang="ts">
  import { Radio, type RadioRootProps } from '../../index.js';
  import { RadioGroup } from '../../../radio-group/index.js';
  import { Field } from '../../../field/index.js';

  export type RadioRootScenario =
    | 'checked-unchecked-attrs'
    | 'does-not-forward-value'
    | 'null-value'
    | 'native-button-label'
    | 'sibling-label'
    | 'dynamic-id-labels'
    | 'prefer-aria-label'
    | 'parent-click'
    | 'arrow-no-parent-click'
    | 'disabled-aria'
    | 'disabled-field-focus'
    | 'disabled-checked-native-button'
    | 'dynamic-disabled-tab-stop'
    | 'readonly-field-focus';

  export interface RadioRootUpstreamHostProps {
    scenario: RadioRootScenario;
    nativeButton?: boolean;
    enabled?: string[];
    onclick?: RadioRootProps['onclick'];
    onParentClick?: () => void;
  }

  let {
    scenario,
    nativeButton = false,
    enabled = [],
    onclick,
    onParentClick,
  }: RadioRootUpstreamHostProps = $props();

  let dynamicId = $state('radio-input-a');
</script>

{#snippet buttonRender(props: Record<string, any>)}
  <button {...props}></button>
{/snippet}

{#if scenario === 'checked-unchecked-attrs'}
  <RadioGroup defaultValue="checked">
    <Radio.Root value="checked" data-testid="checked" />
    <Radio.Root value="unchecked" data-testid="unchecked" />
  </RadioGroup>
{:else if scenario === 'does-not-forward-value'}
  <RadioGroup>
    <Radio.Root value="test" data-testid="radio-root" />
  </RadioGroup>
{:else if scenario === 'null-value'}
  <RadioGroup>
    <Radio.Root value={null} data-testid="radio-null" />
    <Radio.Root value="a" data-testid="radio-a" />
  </RadioGroup>
{:else if scenario === 'native-button-label'}
  <div>
    <label data-testid="label" for="myRadio">A</label>
    <RadioGroup defaultValue="b">
      <Radio.Root value="a" id="myRadio" nativeButton render={buttonRender} data-testid="a" />
      <Radio.Root value="b" data-testid="b" />
    </RadioGroup>
  </div>
{:else if scenario === 'sibling-label'}
  <div>
    <label for="radio-input">Label</label>
    <RadioGroup>
      <Radio.Root value="a" id="radio-input" />
    </RadioGroup>
  </div>
{:else if scenario === 'dynamic-id-labels'}
  <label for="radio-input-a">Label A</label>
  <label for="radio-input-b">Label B</label>
  <RadioGroup>
    <Radio.Root value="a" id={dynamicId} />
  </RadioGroup>
  <button type="button" onclick={() => (dynamicId = 'radio-input-b')}>Toggle</button>
{:else if scenario === 'prefer-aria-label'}
  <RadioGroup>
    <label>
      <Radio.Root value="a" aria-label="Apple" />
      Apple
    </label>
  </RadioGroup>
{:else if scenario === 'parent-click'}
  <RadioGroup>
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div onclick={onParentClick}>
      <Radio.Root
        value="a"
        {nativeButton}
        render={nativeButton ? buttonRender : undefined}
        data-testid="radio"
        {onclick}
      />
    </div>
  </RadioGroup>
{:else if scenario === 'arrow-no-parent-click'}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div onclick={onParentClick}>
    <RadioGroup defaultValue="a">
      <Radio.Root value="a" data-testid="radio-a" />
      <Radio.Root value="b" data-testid="radio-b" />
    </RadioGroup>
  </div>
{:else if scenario === 'disabled-aria'}
  <RadioGroup>
    <Radio.Root value="a" disabled data-testid="radio" />
  </RadioGroup>
{:else if scenario === 'disabled-field-focus'}
  <Field.Root data-testid="field">
    <Radio.Root value="a" disabled data-testid="radio" />
  </Field.Root>
{:else if scenario === 'disabled-checked-native-button'}
  <RadioGroup defaultValue="b">
    <Radio.Root value="a" disabled nativeButton>
      {#snippet render(props)}
        <button {...props}>A</button>
      {/snippet}
    </Radio.Root>
    <Radio.Root value="b" disabled nativeButton>
      {#snippet render(props)}
        <button {...props}>B</button>
      {/snippet}
    </Radio.Root>
    <Radio.Root value="c" nativeButton>
      {#snippet render(props)}
        <button {...props}>C</button>
      {/snippet}
    </Radio.Root>
  </RadioGroup>
{:else if scenario === 'dynamic-disabled-tab-stop'}
  <RadioGroup defaultValue="b">
    <Radio.Root value="a" disabled={!enabled.includes('a')} />
    <Radio.Root value="b" disabled={!enabled.includes('b')} />
  </RadioGroup>
{:else if scenario === 'readonly-field-focus'}
  <Field.Root data-testid="field">
    <Radio.Root value="a" readOnly data-testid="radio" />
  </Field.Root>
{/if}
