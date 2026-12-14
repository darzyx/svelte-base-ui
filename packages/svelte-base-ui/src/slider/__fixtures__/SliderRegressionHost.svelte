<script lang="ts">
  import { Slider } from '../index.js';
  import { Field } from '../../field/index.js';
  import { Tabs } from '../../tabs/index.js';

  let {
    mode = 'single-array',
    onValueChange,
    onThumbFocus,
    onThumbBlur,
  }: {
    mode?: 'single-array' | 'edge-alignment' | 'range-field' | 'inside-tabs';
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
{:else if mode === 'inside-tabs'}
  <Tabs.Root defaultValue="second">
    <Tabs.List>
      <Tabs.Tab value="first">First</Tabs.Tab>
      <Tabs.Tab value="second">Second</Tabs.Tab>
    </Tabs.List>
    <Tabs.Panel value="first" keepMounted>Tab 1</Tabs.Panel>
    <Tabs.Panel value="second" data-testid="tabs-panel-second">
      <Slider.Root defaultValue={50} min={0} max={100} {onValueChange} data-testid="slider-root">
        <Slider.Control data-testid="slider-control">
          <Slider.Track data-testid="slider-track">
            <Slider.Indicator />
            <Slider.Thumb data-testid="slider-thumb" />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
    </Tabs.Panel>
  </Tabs.Root>
{/if}
