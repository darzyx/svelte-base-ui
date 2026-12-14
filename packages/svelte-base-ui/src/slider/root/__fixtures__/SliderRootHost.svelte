<script lang="ts">
  import { DirectionProvider, type TextDirection } from '../../../direction-provider/index.js';
  import { Field } from '../../../field/index.js';
  import { Form } from '../../../form/index.js';
  import { Slider, type SliderRootProps } from '../../index.js';
  import type { Orientation, StyleProperties } from '../../../types/index.js';

  export type SliderRootScenario =
    | 'single'
    | 'range'
    | 'multi'
    | 'ssr-label'
    | 'aria-labelledby'
    | 'rtl-single'
    | 'disabled-subcomponents'
    | 'disabled-second-thumb'
    | 'disabled-single-thumb'
    | 'non-integer-three'
    | 'controlled-tap'
    | 'preventable-control'
    | 'touch-target-wrapper'
    | 'mouse-target-wrapper'
    | 'keyboard-dir'
    | 'keyboard-dir-range'
    | 'keypress-invalid-value'
    | 'form-clear-errors'
    | 'form-submit-single'
    | 'form-submit-range'
    | 'form-submit-clamped-range'
    | 'form-submit-clamped-single'
    | 'form-submit-external'
    | 'field-disabled'
    | 'field-name'
    | 'field-basic'
    | 'field-range'
    | 'field-thumbs-focus'
    | 'field-validate-on-submit'
    | 'field-validate-invalid-submit'
    | 'field-validate-on-blur'
    | 'field-validate-on-blur-single-array'
    | 'field-validate-on-change'
    | 'field-validate-on-change-range'
    | 'field-validate-external'
    | 'field-validate-range-submit'
    | 'field-validate-omitted'
    | 'field-label'
    | 'slider-label'
    | 'slider-label-range'
    | 'slider-label-get-aria-label'
    | 'slider-no-label'
    | 'slider-label-dynamic-id'
    | 'field-description';

  export interface SliderRootHostProps {
    scenario: SliderRootScenario;
    id?: string | undefined;
    value?: number | readonly number[] | undefined;
    defaultValue?: number | readonly number[] | undefined;
    disabled?: boolean | undefined;
    min?: number | undefined;
    max?: number | undefined;
    step?: number | undefined;
    largeStep?: number | undefined;
    minStepsBetweenValues?: number | undefined;
    orientation?: Orientation | undefined;
    direction?: TextDirection | undefined;
    name?: string | undefined;
    form?: string | undefined;
    format?: Intl.NumberFormatOptions | undefined;
    locale?: Intl.LocalesArgument | undefined;
    thumbCollisionBehavior?: 'push' | 'swap' | 'none' | undefined;
    style?: StyleProperties | string | undefined;
    firstMounted?: boolean | undefined;
    firstDisabled?: boolean | undefined;
    rangeValue?: boolean | undefined;
    preventPointerDown?: (() => boolean) | undefined;
    onValueChange?: SliderRootProps['onValueChange'];
    onValueCommitted?: SliderRootProps['onValueCommitted'];
    onWrapperTouchStart?: (event: TouchEvent) => void;
    onWrapperMouseDown?: (event: MouseEvent) => void;
    onSubmit?: (event: SubmitEvent) => void;
    onFormSubmit?: (values: Record<string, any>, details: any) => void;
    validate?: (value: unknown) => string | string[] | null | void;
  }

  let {
    scenario,
    id,
    value,
    defaultValue,
    disabled = false,
    min = 0,
    max = 100,
    step = 1,
    largeStep = 10,
    minStepsBetweenValues = 0,
    orientation = 'horizontal',
    direction = 'ltr',
    name,
    form,
    format,
    locale,
    thumbCollisionBehavior = 'push',
    style,
    firstMounted = true,
    firstDisabled = false,
    rangeValue = false,
    preventPointerDown,
    onValueChange,
    onValueCommitted,
    onWrapperTouchStart,
    onWrapperMouseDown,
    onSubmit,
    onFormSubmit,
    validate,
  }: SliderRootHostProps = $props();

  let controlledTapVal = $state(0);
  let invalidVal = $state(5.4698);
  let externalValidateVal = $state(0);

  const USD_NUMBER_FORMAT: Intl.NumberFormatOptions = {
    style: 'currency',
    currency: 'USD',
  };
</script>

{#if scenario === 'single'}
  <Slider.Root
    data-testid="root"
    {id}
    {value}
    {defaultValue}
    {disabled}
    {min}
    {max}
    {step}
    {largeStep}
    {minStepsBetweenValues}
    {orientation}
    {name}
    {form}
    {format}
    {locale}
    {thumbCollisionBehavior}
    {style}
    {onValueChange}
    {onValueCommitted}
  >
    <Slider.Value data-testid="value" />
    <Slider.Control data-testid="control">
      <Slider.Track>
        <Slider.Indicator />
        <Slider.Thumb data-testid="thumb" />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'range'}
  <Slider.Root
    data-testid="root"
    {id}
    {value}
    {defaultValue}
    {disabled}
    {min}
    {max}
    {step}
    {largeStep}
    {minStepsBetweenValues}
    {orientation}
    {name}
    {form}
    {format}
    {locale}
    {thumbCollisionBehavior}
    {style}
    {onValueChange}
    {onValueCommitted}
  >
    <Slider.Value data-testid="value" />
    <Slider.Control data-testid="control">
      <Slider.Track>
        <Slider.Indicator />
        <Slider.Thumb index={0} data-testid="thumb" />
        <Slider.Thumb index={1} data-testid="thumb" />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'multi'}
  <Slider.Root
    data-testid="root"
    {value}
    {defaultValue}
    {min}
    {max}
    {step}
    {thumbCollisionBehavior}
    {onValueChange}
    {onValueCommitted}
  >
    <Slider.Value data-testid="value" />
    <Slider.Control data-testid="control">
      <Slider.Track>
        <Slider.Indicator />
        <Slider.Thumb index={0} data-testid="thumb" />
        <Slider.Thumb index={1} data-testid="thumb" />
        <Slider.Thumb index={2} data-testid="thumb" />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'ssr-label'}
  <Slider.Root defaultValue={30} data-testid="root">
    <Slider.Label data-testid="label">Volume</Slider.Label>
    <Slider.Control>
      <Slider.Track>
        <Slider.Thumb />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'aria-labelledby'}
  <Slider.Root defaultValue={30} aria-labelledby="labelId" data-testid="root">
    <Slider.Value />
    <Slider.Control>
      <Slider.Track>
        <Slider.Indicator />
        <Slider.Thumb />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'rtl-single'}
  <div dir="rtl">
    <DirectionProvider direction="rtl">
      <Slider.Root data-testid="root" value={30} {onValueChange}>
        <Slider.Value data-testid="value" />
        <Slider.Control data-testid="control">
          <Slider.Track>
            <Slider.Indicator />
            <Slider.Thumb data-testid="thumb" />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
    </DirectionProvider>
  </div>
{:else if scenario === 'disabled-subcomponents'}
  <Slider.Root defaultValue={30} disabled data-testid="root">
    <Slider.Value data-testid="value" />
    <Slider.Control data-testid="control">
      <Slider.Track data-testid="track">
        <Slider.Indicator data-testid="indicator" />
        <Slider.Thumb data-testid="thumb" />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'disabled-second-thumb'}
  <Slider.Root
    defaultValue={[20, 80]}
    {thumbCollisionBehavior}
    {style}
    {onValueChange}
  >
    <Slider.Control data-testid="control">
      <Slider.Track>
        <Slider.Indicator />
        <Slider.Thumb index={0} data-testid="thumb-0" />
        <Slider.Thumb index={1} disabled data-testid="thumb-1" />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'disabled-single-thumb'}
  <Slider.Root defaultValue={20} {onValueChange}>
    <Slider.Control data-testid="control">
      <Slider.Track>
        <Slider.Indicator />
        <Slider.Thumb disabled />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'non-integer-three'}
  <Slider.Root value={51.1} min={-100} max={100} step={0.00000001}>
    <Slider.Control><Slider.Thumb /></Slider.Control>
  </Slider.Root>
  <Slider.Root value={0.00000005} min={-100} max={100} step={0.00000001}>
    <Slider.Control><Slider.Thumb /></Slider.Control>
  </Slider.Root>
  <Slider.Root value={1e-7} min={-100} max={100} step={0.00000001}>
    <Slider.Control><Slider.Thumb /></Slider.Control>
  </Slider.Root>
{:else if scenario === 'controlled-tap'}
  <Slider.Root
    value={controlledTapVal}
    onValueChange={(next) => (controlledTapVal = next as number)}
    {onValueCommitted}
  >
    <Slider.Control data-testid="control">
      <Slider.Thumb />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'preventable-control'}
  <Slider.Root defaultValue={0} {onValueChange} {onValueCommitted}>
    <Slider.Control
      data-testid="control"
      onpointerdown={(event) => {
        if (preventPointerDown?.()) {
          event.preventDefault();
        }
      }}
    >
      <Slider.Thumb />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'touch-target-wrapper'}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div ontouchstart={onWrapperTouchStart}>
    <Slider.Root value={0} {onValueChange}>
      <Slider.Control data-testid="control">
        <Slider.Thumb />
      </Slider.Control>
    </Slider.Root>
  </div>
{:else if scenario === 'mouse-target-wrapper'}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div onmousedown={onWrapperMouseDown}>
    <Slider.Root value={0} {onValueChange}>
      <Slider.Control data-testid="control">
        <Slider.Thumb />
      </Slider.Control>
    </Slider.Root>
  </div>
{:else if scenario === 'keyboard-dir'}
  <div dir={direction}>
    <DirectionProvider {direction}>
      <Slider.Root
        {orientation}
        {defaultValue}
        {min}
        {max}
        {step}
        {largeStep}
        {onValueChange}
      >
        <Slider.Control>
          <Slider.Track>
            <Slider.Indicator />
            <Slider.Thumb data-testid="thumb" />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
    </DirectionProvider>
  </div>
{:else if scenario === 'keyboard-dir-range'}
  <div dir={direction}>
    <DirectionProvider {direction}>
      <Slider.Root {defaultValue} {min} {max} {onValueChange}>
        <Slider.Control>
          <Slider.Track>
            <Slider.Indicator />
            <Slider.Thumb index={0} />
            <Slider.Thumb index={1} />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
    </DirectionProvider>
  </div>
{:else if scenario === 'keypress-invalid-value'}
  <Slider.Root
    value={invalidVal}
    onValueChange={(next) => (invalidVal = next as number)}
    min={0}
    max={10}
    step={1}
  >
    <Slider.Control>
      <Slider.Track>
        <Slider.Indicator />
        <Slider.Thumb data-testid="thumb" />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'form-clear-errors'}
  <Form errors={{ test: 'test' }}>
    <Field.Root name="test" data-testid="field">
      <Slider.Root data-testid="slider" defaultValue={50}>
        <Slider.Value data-testid="value" />
        <Slider.Control data-testid="control">
          <Slider.Track>
            <Slider.Indicator />
            <Slider.Thumb data-testid="thumb" />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
      <Field.Error data-testid="error" />
    </Field.Root>
  </Form>
{:else if scenario === 'form-submit-single'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="slider">
      <Slider.Root defaultValue={25} format={USD_NUMBER_FORMAT}>
        <Slider.Control>
          <Slider.Thumb />
        </Slider.Control>
      </Slider.Root>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-submit-range'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="slider">
      <Slider.Root defaultValue={[25, 50]} format={USD_NUMBER_FORMAT}>
        <Slider.Control>
          <Slider.Thumb />
          <Slider.Thumb />
        </Slider.Control>
      </Slider.Root>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-submit-clamped-range'}
  <Form {onFormSubmit}>
    <Field.Root name="slider">
      <Slider.Root defaultValue={[19, 41]} min={20} max={40}>
        <Slider.Control>
          <Slider.Thumb />
          <Slider.Thumb />
        </Slider.Control>
      </Slider.Root>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-submit-clamped-single'}
  <Form {onFormSubmit}>
    <Field.Root name="slider">
      <Slider.Root defaultValue={5} min={20} max={40}>
        <Slider.Control>
          <Slider.Thumb />
        </Slider.Control>
      </Slider.Root>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-submit-external'}
  <form id="external-form" onsubmit={onSubmit}>
    <button type="submit">Submit</button>
  </form>
  <Slider.Root name="slider" form="external-form" defaultValue={25}>
    <Slider.Control>
      <Slider.Thumb />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'field-disabled'}
  <Field.Root disabled>
    <Slider.Root data-testid="root">
      <Slider.Control>
        <Slider.Thumb />
      </Slider.Control>
    </Slider.Root>
  </Field.Root>
{:else if scenario === 'field-name'}
  <Field.Root name="field-slider">
    <Slider.Root>
      <Slider.Control>
        <Slider.Thumb />
      </Slider.Control>
    </Slider.Root>
  </Field.Root>
{:else if scenario === 'field-basic'}
  <Field.Root>
    <Slider.Root data-testid="root">
      <Slider.Control>
        <Slider.Thumb />
      </Slider.Control>
    </Slider.Root>
  </Field.Root>
{:else if scenario === 'field-range'}
  <Field.Root>
    <Slider.Root data-testid="root" defaultValue={[20, 40]}>
      <Slider.Control>
        <Slider.Thumb index={0} />
        <Slider.Thumb index={1} />
      </Slider.Control>
    </Slider.Root>
  </Field.Root>
{:else if scenario === 'field-thumbs-focus'}
  <Field.Root data-testid="root">
    <Slider.Root defaultValue={rangeValue ? [20, 40] : 20}>
      <Slider.Control>
        {#if firstMounted}
          <Slider.Thumb disabled={firstDisabled} />
        {/if}
        {#if rangeValue}
          <Slider.Thumb />
        {/if}
      </Slider.Control>
    </Slider.Root>
  </Field.Root>
{:else if scenario === 'field-validate-on-submit'}
  <Form>
    <Field.Root validate={(val) => ((val as number) > 90 ? 'error' : null)}>
      <Slider.Root defaultValue={99} data-testid="root">
        <Slider.Control>
          <Slider.Thumb data-testid="thumb" />
        </Slider.Control>
      </Slider.Root>
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'field-validate-invalid-submit'}
  <Form>
    <Field.Root validate={() => 'error'}>
      <Slider.Root defaultValue={50}>
        <Slider.Control>
          <Slider.Thumb />
        </Slider.Control>
      </Slider.Root>
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'field-validate-on-blur'}
  <Field.Root
    validationMode="onBlur"
    validate={(val) => ((val as number) > 1 ? 'error' : null)}
  >
    <Slider.Root>
      <Slider.Control>
        <Slider.Thumb />
      </Slider.Control>
    </Slider.Root>
    <Field.Error data-testid="error" />
  </Field.Root>
{:else if scenario === 'field-validate-on-blur-single-array'}
  <Field.Root validationMode="onBlur" {validate}>
    <Slider.Root defaultValue={[25]}>
      <Slider.Control>
        <Slider.Thumb />
      </Slider.Control>
    </Slider.Root>
  </Field.Root>
{:else if scenario === 'field-validate-on-change'}
  <Field.Root validationMode="onChange" {validate}>
    <Slider.Root defaultValue={0}>
      <Slider.Control>
        <Slider.Thumb />
      </Slider.Control>
    </Slider.Root>
  </Field.Root>
{:else if scenario === 'field-validate-on-change-range'}
  <Field.Root validationMode="onChange" {validate}>
    <Slider.Root defaultValue={[0, 5]}>
      <Slider.Control>
        <Slider.Thumb index={0} />
        <Slider.Thumb index={1} />
      </Slider.Control>
    </Slider.Root>
  </Field.Root>
{:else if scenario === 'field-validate-external'}
  <Field.Root validationMode="onChange" {validate} name="volume">
    <Slider.Root
      value={externalValidateVal}
      onValueChange={(next) => (externalValidateVal = next as number)}
    >
      <Slider.Control>
        <Slider.Thumb />
      </Slider.Control>
    </Slider.Root>
  </Field.Root>
  <button type="button" onclick={() => (externalValidateVal = 5)}>Set externally</button>
{:else if scenario === 'field-validate-range-submit'}
  <Form onsubmit={onSubmit}>
    <Field.Root {validate}>
      <Slider.Root defaultValue={[5, 12]}>
        <Slider.Control>
          <Slider.Thumb index={0} />
          <Slider.Thumb index={1} />
        </Slider.Control>
      </Slider.Root>
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'field-validate-omitted'}
  <Form>
    <Field.Root {validate}>
      <Slider.Root defaultValue={50}>
        <Slider.Control data-testid="control">
          <Slider.Track>
            <Slider.Thumb aria-label="Value" />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'field-label'}
  <Field.Root>
    <Slider.Root>
      <Slider.Control>
        <Slider.Thumb />
      </Slider.Control>
    </Slider.Root>
    <Field.Label data-testid="label" />
  </Field.Root>
{:else if scenario === 'slider-label'}
  <Slider.Root>
    <Slider.Label data-testid="label">Volume</Slider.Label>
    <Slider.Control>
      <Slider.Thumb />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'slider-label-range'}
  <Slider.Root defaultValue={[20, 80]}>
    <Slider.Label data-testid="label">Price range</Slider.Label>
    <Slider.Control>
      <Slider.Track>
        <Slider.Thumb aria-label="Minimum price" />
        <Slider.Thumb aria-label="Maximum price" />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'slider-label-get-aria-label'}
  <Slider.Root defaultValue={[20, 80]}>
    <Slider.Label>Price range</Slider.Label>
    <Slider.Control>
      <Slider.Track>
        <Slider.Thumb getAriaLabel={() => 'Minimum price'} />
        <Slider.Thumb getAriaLabel={() => 'Maximum price'} />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'slider-no-label'}
  <Slider.Root>
    <Slider.Control>
      <Slider.Thumb aria-label="Volume" />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'slider-label-dynamic-id'}
  <Slider.Root {id} defaultValue={30} data-testid="root">
    <Slider.Label data-testid="label">Volume</Slider.Label>
    <Slider.Control>
      <Slider.Track>
        <Slider.Thumb />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'field-description'}
  <Field.Root>
    <Slider.Root data-testid="slider" aria-describedby="external-description">
      <Slider.Control />
    </Slider.Root>
    <Field.Description data-testid="description" />
  </Field.Root>
{/if}
