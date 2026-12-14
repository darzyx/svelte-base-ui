<script lang="ts">
  import { DirectionProvider } from '../../direction-provider/index.js';
  import { Slider } from '../index.js';

  let {
    defaultValue = 50,
    min = 0,
    max = 100,
    step = 1,
    largeStep = 10,
    minStepsBetweenValues = 0,
    orientation = 'horizontal',
    direction = 'ltr',
    disabled = false,
    name,
    inForm = false,
    onValueChange,
    onValueCommitted,
  }: {
    defaultValue?: number | number[];
    min?: number;
    max?: number;
    step?: number;
    largeStep?: number;
    minStepsBetweenValues?: number;
    orientation?: 'horizontal' | 'vertical';
    direction?: 'ltr' | 'rtl';
    disabled?: boolean;
    name?: string;
    inForm?: boolean;
    onValueChange?: (val: number | number[], details: any) => void;
    onValueCommitted?: (val: number | number[], details: any) => void;
  } = $props();

  const isRange = $derived(Array.isArray(defaultValue));
</script>

{#snippet sliderWidget()}
  <DirectionProvider {direction}>
    <Slider.Root
      {defaultValue}
      {min}
      {max}
      {step}
      {largeStep}
      {minStepsBetweenValues}
      {orientation}
      {disabled}
      {name}
      {onValueChange}
      {onValueCommitted}
      data-testid="slider-root"
    >
      <Slider.Value data-testid="slider-value" />
      <Slider.Control
        data-testid="slider-control"
        style={orientation === 'vertical'
          ? 'display:flex;align-items:center;height:200px;width:24px;'
          : 'display:flex;align-items:center;width:200px;height:24px;'}
      >
        <Slider.Track
          data-testid="slider-track"
          style={orientation === 'vertical'
            ? 'position:relative;height:200px;width:6px;'
            : 'position:relative;width:200px;height:6px;'}
        >
          <Slider.Indicator data-testid="slider-indicator" />
          {#if isRange}
            <Slider.Thumb index={0} data-testid="thumb-0" style="width:16px;height:16px;" />
            <Slider.Thumb index={1} data-testid="thumb-1" style="width:16px;height:16px;" />
          {:else}
            <Slider.Thumb data-testid="thumb-0" style="width:16px;height:16px;" />
          {/if}
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  </DirectionProvider>
{/snippet}

{#if inForm}
  <form data-testid="slider-form">
    {@render sliderWidget()}
    <button type="reset" data-testid="slider-reset">Reset</button>
  </form>
{:else}
  {@render sliderWidget()}
{/if}
