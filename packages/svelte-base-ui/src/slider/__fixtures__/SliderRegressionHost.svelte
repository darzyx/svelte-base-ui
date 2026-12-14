<script lang="ts">
  import { Slider } from '../index.js';
  import { Field } from '../../field/index.js';

  let {
    mode = 'single-array',
    onValueChange,
    onThumbFocus,
    onThumbBlur,
  }: {
    mode?: 'single-array' | 'edge-alignment' | 'range-field';
    onValueChange?: (val: any) => void;
    onThumbFocus?: (e: FocusEvent) => void;
    onThumbBlur?: (e: FocusEvent) => void;
  } = $props();

  let singleArray = $state<number[]>([50]);
  let rangeVal = $state<number[]>([20, 80]);
</script>

{#if mode === 'single-array'}
  <Slider.Root bind:value={singleArray} {onValueChange} data-testid="slider-root">
    <Slider.Control data-testid="slider-control">
      <Slider.Track>
        <Slider.Indicator data-testid="slider-indicator" />
        <Slider.Thumb data-testid="slider-thumb" />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if mode === 'edge-alignment'}
  <Slider.Root defaultValue={50} thumbAlignment="edge" data-testid="slider-root">
    <Slider.Control data-testid="slider-control">
      <Slider.Track>
        <Slider.Indicator data-testid="slider-indicator" />
        <Slider.Thumb data-testid="slider-thumb" />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if mode === 'range-field'}
  <Field.Root data-testid="field-root">
    <Field.Label data-testid="field-label">Price Range</Field.Label>
    <Slider.Root
      bind:value={rangeVal}
      min={0}
      max={100}
      step={5}
      minStepsBetweenValues={2}
      {onValueChange}
      data-testid="slider-root"
    >
      <Slider.Control data-testid="slider-control">
        <Slider.Track>
          <Slider.Indicator data-testid="slider-indicator" />
          <Slider.Thumb
            index={0}
            data-testid="thumb-0"
            onfocus={onThumbFocus}
            onblur={onThumbBlur}
          />
          <Slider.Thumb index={1} data-testid="thumb-1" />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  </Field.Root>
{/if}
