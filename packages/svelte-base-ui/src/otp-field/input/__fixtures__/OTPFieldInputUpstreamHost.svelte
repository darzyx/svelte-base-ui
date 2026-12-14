<script lang="ts">
  import { OTPField, type OTPFieldRootProps } from '../../index.js';
  import { Field } from '../../../field/index.js';
  import { DirectionProvider } from '../../../direction-provider/index.js';

  export type OTPInputScenario =
    | 'default'
    | 'rtl'
    | 'prevent-mousedown'
    | 'prevent-focus'
    | 'prevent-blur'
    | 'parent-keydown'
    | 'tab-out'
    | 'field-label'
    | 'native-label'
    | 'native-label-with-aria-label'
    | 'aria-label-no-label'
    | 'field-label-with-aria-label'
    | 'android-3';

  export interface OTPFieldInputUpstreamHostProps {
    scenario?: OTPInputScenario;
    length?: number;
    defaultValue?: string;
    validationType?: OTPFieldRootProps['validationType'];
    disabled?: boolean;
    readOnly?: boolean;
    onValueChange?: OTPFieldRootProps['onValueChange'];
    onValueInvalid?: OTPFieldRootProps['onValueInvalid'];
    onParentKeyDown?: (event: KeyboardEvent) => void;
  }

  let {
    scenario = 'default',
    length = 6,
    defaultValue = '',
    validationType = 'numeric',
    disabled = false,
    readOnly = false,
    onValueChange,
    onValueInvalid,
    onParentKeyDown,
  }: OTPFieldInputUpstreamHostProps = $props();
</script>

{#snippet slots(count: number)}
  {#each Array.from({ length: count }, (_, idx) => idx) as i (i)}
    <OTPField.Input />
  {/each}
{/snippet}

{#if scenario === 'default'}
  <OTPField.Root
    {length}
    {defaultValue}
    {validationType}
    {disabled}
    {readOnly}
    {onValueChange}
    {onValueInvalid}
  >
    {@render slots(length)}
  </OTPField.Root>
{:else if scenario === 'rtl'}
  <DirectionProvider direction="rtl">
    <OTPField.Root {length} {defaultValue} {validationType} {disabled} {readOnly} {onValueChange}>
      {@render slots(length)}
    </OTPField.Root>
  </DirectionProvider>
{:else if scenario === 'prevent-mousedown'}
  <OTPField.Root length={2}>
    <OTPField.Input onmousedown={(event: MouseEvent) => event.preventDefault()} />
    <OTPField.Input />
  </OTPField.Root>
{:else if scenario === 'prevent-focus'}
  <OTPField.Root data-testid="root" length={1}>
    <OTPField.Input onfocus={(event: FocusEvent) => event.preventDefault()} />
  </OTPField.Root>
{:else if scenario === 'prevent-blur'}
  <OTPField.Root data-testid="root" length={1}>
    <OTPField.Input onblur={(event: FocusEvent) => event.preventDefault()} />
  </OTPField.Root>
  <button type="button">Outside</button>
{:else if scenario === 'parent-keydown'}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div onkeydown={onParentKeyDown}>
    <OTPField.Root {length} {defaultValue} {disabled} {readOnly}>
      {@render slots(length)}
    </OTPField.Root>
  </div>
{:else if scenario === 'tab-out'}
  <OTPField.Root {length} {defaultValue}>
    {@render slots(length)}
  </OTPField.Root>
  <button type="button">Next</button>
{:else if scenario === 'field-label'}
  <Field.Root>
    <Field.Label data-testid="label">Verification code</Field.Label>
    <Field.Description data-testid="description">Enter the code.</Field.Description>
    <OTPField.Root {length}>
      {@render slots(length)}
    </OTPField.Root>
  </Field.Root>
{:else if scenario === 'native-label'}
  <label for="verification-code">Verification code</label>
  <OTPField.Root id="verification-code" {length}>
    {@render slots(length)}
  </OTPField.Root>
{:else if scenario === 'native-label-with-aria-label'}
  <label for="verification-code">Verification code</label>
  <OTPField.Root id="verification-code" {length}>
    <OTPField.Input aria-label="Character 1 of 6" />
    <OTPField.Input aria-label="Character 2 of 6" />
    <OTPField.Input />
    <OTPField.Input />
    <OTPField.Input />
    <OTPField.Input />
  </OTPField.Root>
{:else if scenario === 'aria-label-no-label'}
  <OTPField.Root {length}>
    <OTPField.Input aria-label="Character 1 of 6" />
    <OTPField.Input />
    <OTPField.Input />
    <OTPField.Input />
    <OTPField.Input />
    <OTPField.Input />
  </OTPField.Root>
{:else if scenario === 'field-label-with-aria-label'}
  <Field.Root>
    <Field.Label>Verification code</Field.Label>
    <OTPField.Root {length}>
      <OTPField.Input aria-label="Character 1 of 6" />
      <OTPField.Input />
      <OTPField.Input />
      <OTPField.Input />
      <OTPField.Input />
      <OTPField.Input />
    </OTPField.Root>
  </Field.Root>
{:else if scenario === 'android-3'}
  <OTPField.Root length={3} validationType="alphanumeric" {onValueChange}>
    <OTPField.Input />
    <OTPField.Input />
    <OTPField.Input />
  </OTPField.Root>
{/if}
