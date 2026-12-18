<script lang="ts">
  import { Field } from '../../../field/index.js';
  import { Slider, type SliderRootProps, type SliderThumbProps } from '../../index.js';

  export type SliderThumbScenario =
    | 'index-attr'
    | 'thumb-disabled-only'
    | 'aria-attr'
    | 'aria-valuetext-precedence'
    | 'ssr-format-locale'
    | 'hidden-input-alignment'
    | 'edge-resize'
    | 'edge-value-change'
    | 'edge-min-max-equal'
    | 'edge-last-thumb-change'
    | 'edge-first-thumb-change'
    | 'edge-unmount-on-show'
    | 'edge-before-paint'
    | 'keydown'
    | 'extra-thumbs'
    | 'focus-single'
    | 'focus-multiple'
    | 'focus-field-range'
    | 'focus-field-control-child'
    | 'change'
    | 'change-bounds'
    | 'change-non-integer'
    | 'tabindex'
    | 'children-sibling'
    | 'children-render-snippet'
    | 'input-ref'
    | 'vertical-grab-offset'
    | 'stacking-order'
    | 'visibility-single'
    | 'visibility-range'
    | 'drag-single'
    | 'drag-multiple'
    | 'collision'
    | 'collision-swap-min-steps'
    | 'external-single'
    | 'external-multiple'
    | 'external-out-of-bounds'
    | 'ssr-single'
    | 'ssr-edge-single'
    | 'ssr-edge-multiple'
    | 'ssr-multiple';

  export interface SliderThumbHostProps {
    scenario: SliderThumbScenario;
    ariaAttr?: 'aria-label' | 'aria-labelledby' | 'aria-describedby' | 'aria-valuetext';
    tabIndex?: number | undefined;
    thumbCollisionBehavior?: 'none' | 'push' | 'swap';
    format?: Intl.NumberFormatOptions | undefined;
    width?: number | undefined;
    max?: number | undefined;
    value?: number[] | undefined;
    onShown?: () => void;
    onValueChange?: SliderRootProps['onValueChange'];
    onValueCommitted?: SliderRootProps['onValueCommitted'];
    onkeydown?: SliderThumbProps['onkeydown'];
    onfocus?: SliderThumbProps['onfocus'];
    onblur?: SliderThumbProps['onblur'];
    validate?: (value: unknown) => string | string[] | null;
  }

  let {
    scenario,
    ariaAttr = 'aria-label',
    tabIndex,
    thumbCollisionBehavior = 'push',
    format,
    width = 200,
    max = 100,
    value = [20, 50, 80],
    onShown,
    onValueChange,
    onValueCommitted,
    onkeydown,
    onfocus,
    onblur,
    validate,
  }: SliderThumbHostProps = $props();

  let inputRef = $state<HTMLInputElement | null | undefined>(null);
  let visible = $state(false);
  let singleVal = $state(20);
  let multiVal = $state<number[]>([20, 50]);
  let oobVal = $state(50);
  let unmountOnShowMounted = $state(true);
  let indicatorEl = $state<HTMLDivElement | null | undefined>(null);

  $effect.pre(() => {
    if (scenario !== 'edge-unmount-on-show' || !unmountOnShowMounted || !indicatorEl) return;
    if (indicatorEl.style.visibility !== 'hidden') {
      onShown?.();
      unmountOnShowMounted = false;
    }
  });

  const ariaProps = $derived({ [ariaAttr]: 'test' });
</script>

{#if scenario === 'index-attr'}
  <Slider.Root defaultValue={50}>
    <Slider.Control>
      <Slider.Thumb data-testid="thumb" />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'thumb-disabled-only'}
  <Slider.Root defaultValue={50}>
    <Slider.Control>
      <Slider.Thumb disabled data-testid="thumb" />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'ssr-format-locale'}
  <Slider.Root defaultValue={1000} max={2000} {format}>
    <Slider.Control>
      <Slider.Thumb />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'hidden-input-alignment'}
  <Slider.Root defaultValue={50}>
    <Slider.Control style={{ position: 'relative', width: 100, height: 10 }}>
      <Slider.Thumb data-testid="thumb" style={{ width: 10, height: 10 }} />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'edge-resize'}
  <Slider.Root defaultValue={0} thumbAlignment="edge" style={{ width }}>
    <Slider.Control
      data-testid="control"
      style={{ position: 'relative', width: '100%', height: '10px' }}
    >
      <Slider.Track style={{ position: 'relative', width: '100%', height: '10px' }}>
        <Slider.Thumb data-testid="thumb" style={{ width: '40px', height: '10px' }} />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'edge-value-change'}
  <Slider.Root defaultValue={0} thumbAlignment="edge" style={{ width: '200px' }}>
    <Slider.Control
      data-testid="control"
      style={{ position: 'relative', width: '100%', height: '10px' }}
    >
      <Slider.Track style={{ position: 'relative', width: '100%', height: '10px' }}>
        <Slider.Thumb data-testid="thumb" style={{ width: '40px', height: '10px' }} />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'edge-min-max-equal'}
  <Slider.Root value={0} min={0} {max} thumbAlignment="edge" style={{ width: '200px' }}>
    <Slider.Control style={{ position: 'relative', width: '100%', height: '10px' }}>
      <Slider.Track style={{ position: 'relative', width: '100%', height: '10px' }}>
        <Slider.Thumb data-testid="thumb" style={{ width: '40px', height: '10px' }} />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'edge-last-thumb-change'}
  <Slider.Root {value} thumbAlignment="edge" style={{ width }}>
    <Slider.Control
      data-testid="control"
      style={{ position: 'relative', width: '100%', height: '10px' }}
    >
      <Slider.Track style={{ position: 'relative', width: '100%', height: '10px' }}>
        <Slider.Indicator data-testid="indicator" />
        {#each value as _, idx (idx)}
          <Slider.Thumb
            index={idx}
            data-testid={`thumb-${idx}`}
            style={{ width: '40px', height: '10px' }}
          />
        {/each}
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'edge-first-thumb-change'}
  <Slider.Root {value} thumbAlignment="edge" style={{ width: '200px' }}>
    <Slider.Control
      data-testid="control"
      style={{ position: 'relative', width: '100%', height: '10px' }}
    >
      <Slider.Track style={{ position: 'relative', width: '100%', height: '10px' }}>
        <Slider.Indicator data-testid="indicator" />
        {#each value as thumbValue, idx (thumbValue)}
          <Slider.Thumb
            index={idx}
            data-testid={`thumb-${thumbValue}`}
            style={{ width: '40px', height: '10px' }}
          />
        {/each}
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'edge-unmount-on-show'}
  {#if unmountOnShowMounted}
    <Slider.Root defaultValue={30} thumbAlignment="edge" style={{ width: '200px' }}>
      <Slider.Control
        data-testid="control"
        style={{ position: 'relative', width: '100%', height: '10px' }}
      >
        <Slider.Track style={{ position: 'relative', width: '100%', height: '10px' }}>
          <Slider.Indicator bind:ref={indicatorEl} />
          <Slider.Thumb style={{ width: '40px', height: '10px' }} />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  {/if}
{:else if scenario === 'edge-before-paint'}
  <div data-testid="wrapper">
    <Slider.Root defaultValue={0} thumbAlignment="edge" style={{ width: '200px' }}>
      <Slider.Control
        data-testid="control"
        style={{ position: 'relative', width: '100%', height: '10px' }}
      >
        <Slider.Track style={{ position: 'relative', width: '100%', height: '10px' }}>
          <Slider.Thumb data-testid="thumb" style={{ width: '40px', height: '10px' }} />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  </div>
{:else if scenario === 'aria-attr'}
  <Slider.Root defaultValue={50}>
    <Slider.Control>
      <Slider.Thumb {...ariaProps} />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'aria-valuetext-precedence'}
  <Slider.Root defaultValue={50}>
    <Slider.Control>
      <Slider.Thumb
        aria-valuetext="ignored"
        getAriaValueText={(formatted) => `${formatted} percent`}
      />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'keydown'}
  <Slider.Root defaultValue={50}>
    <Slider.Control>
      <Slider.Thumb {onkeydown} />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'extra-thumbs'}
  <Slider.Root defaultValue={[10, 20]} {onValueChange} {onValueCommitted}>
    <Slider.Control>
      <Slider.Thumb />
      <Slider.Thumb />
      <Slider.Thumb />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'focus-single'}
  <Slider.Root defaultValue={50}>
    <Slider.Control data-testid="control">
      <Slider.Thumb {onfocus} {onblur} />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'focus-multiple'}
  <Slider.Root defaultValue={[50, 70]}>
    <Slider.Control>
      <Slider.Thumb {onfocus} {onblur} />
      <Slider.Thumb {onfocus} {onblur} />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'focus-field-range'}
  <Field.Root validationMode="onBlur" {validate}>
    <Slider.Root defaultValue={[20, 50]}>
      <Slider.Control>
        <Slider.Thumb index={0} />
        <Slider.Thumb index={1} />
      </Slider.Control>
    </Slider.Root>
  </Field.Root>
{:else if scenario === 'focus-field-control-child'}
  <Field.Root validationMode="onBlur" {validate} data-testid="field">
    <Slider.Root defaultValue={[20, 50]}>
      <Slider.Control>
        <Slider.Thumb index={0} />
        <Slider.Thumb index={1} />
        <button type="button">Help</button>
      </Slider.Control>
    </Slider.Root>
  </Field.Root>
  <button type="button">Outside</button>
{:else if scenario === 'change'}
  <Slider.Root defaultValue={50} {onValueChange}>
    <Slider.Control>
      <Slider.Thumb />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'change-bounds'}
  <Slider.Root defaultValue={50} min={40} max={60} {onValueChange}>
    <Slider.Control>
      <Slider.Thumb />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'change-non-integer'}
  <Slider.Root defaultValue={50} min={-100} max={100} step={0.00000001} {onValueChange}>
    <Slider.Control>
      <Slider.Thumb />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'tabindex'}
  <Slider.Root defaultValue={50}>
    <Slider.Control>
      <Slider.Thumb data-testid="thumb" {tabIndex} />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'children-sibling'}
  <Slider.Root defaultValue={50}>
    <Slider.Control>
      <Slider.Thumb data-testid="thumb">
        <span data-testid="child"></span>
      </Slider.Thumb>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'children-render-snippet'}
  <Slider.Root defaultValue={50}>
    <Slider.Control>
      <Slider.Thumb>
        {#snippet render(props)}
          <div data-testid="thumb" {...props}>
            <span data-testid="child"></span>
          </div>
        {/snippet}
      </Slider.Thumb>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'input-ref'}
  <Slider.Root defaultValue={50}>
    <Slider.Control>
      <Slider.Thumb bind:inputRef />
    </Slider.Control>
  </Slider.Root>
  <button
    type="button"
    onclick={() => {
      inputRef?.focus();
    }}
  >
    Button
  </button>
{:else if scenario === 'vertical-grab-offset'}
  <Slider.Root defaultValue={50} orientation="vertical" {onValueChange}>
    <Slider.Control data-testid="control">
      <Slider.Thumb data-testid="thumb" />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'stacking-order'}
  <Slider.Root defaultValue={[20, 20]}>
    <Slider.Control>
      <Slider.Thumb data-testid="thumb-0" />
      <Slider.Thumb data-testid="thumb-1" />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'visibility-single'}
  <button type="button" onclick={() => (visible = true)}>show</button>
  <div style:display={visible ? 'block' : 'none'}>
    <Slider.Root defaultValue={30} thumbAlignment="edge" style={{ width: '100px' }}>
      <Slider.Control
        data-testid="control"
        style={{ position: 'relative', width: '100%', height: '10px' }}
      >
        <Slider.Track style={{ position: 'relative', width: '100%', height: '10px' }}>
          <Slider.Indicator data-testid="indicator" />
          <Slider.Thumb data-testid="thumb" style={{ width: '10px', height: '10px' }} />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  </div>
{:else if scenario === 'visibility-range'}
  <button type="button" onclick={() => (visible = true)}>show</button>
  <div style:display={visible ? 'block' : 'none'}>
    <Slider.Root defaultValue={[30, 70]} thumbAlignment="edge" style={{ width: '100px' }}>
      <Slider.Control
        data-testid="control"
        style={{ position: 'relative', width: '100%', height: '10px' }}
      >
        <Slider.Track style={{ position: 'relative', width: '100%', height: '10px' }}>
          <Slider.Indicator data-testid="indicator" />
          <Slider.Thumb data-testid="start-thumb" style={{ width: '10px', height: '10px' }} />
          <Slider.Thumb data-testid="end-thumb" style={{ width: '10px', height: '10px' }} />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  </div>
{:else if scenario === 'drag-single'}
  <Slider.Root style={{ width: '1000px' }}>
    <Slider.Control data-testid="control">
      <Slider.Track>
        <Slider.Indicator />
        <Slider.Thumb data-testid="thumb" />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'drag-multiple'}
  <Slider.Root defaultValue={[20, 40]} style={{ width: '1000px' }}>
    <Slider.Control data-testid="control">
      <Slider.Track>
        <Slider.Indicator />
        <Slider.Thumb data-testid="thumb-0" />
        <Slider.Thumb data-testid="thumb-1" />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'collision'}
  <Slider.Root defaultValue={[20, 40]} {thumbCollisionBehavior} style={{ width: '1000px' }}>
    <Slider.Control data-testid="control">
      <Slider.Track>
        <Slider.Indicator />
        <Slider.Thumb index={0} data-testid="thumb1" />
        <Slider.Thumb index={1} />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'collision-swap-min-steps'}
  <Slider.Root
    defaultValue={[20, 40, 60]}
    minStepsBetweenValues={10}
    thumbCollisionBehavior="swap"
    style={{ width: '1000px' }}
  >
    <Slider.Control data-testid="control">
      <Slider.Track>
        <Slider.Indicator />
        <Slider.Thumb index={0} data-testid="thumb1" />
        <Slider.Thumb index={1} />
        <Slider.Thumb index={2} />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'external-single'}
  <button type="button" onclick={() => (singleVal = 55)}>set</button>
  <Slider.Root
    value={singleVal}
    onValueChange={(newVal) => (singleVal = newVal as number)}
    style={{ width: '100px' }}
  >
    <Slider.Control data-testid="control">
      <Slider.Track>
        <Slider.Indicator />
        <Slider.Thumb data-testid="thumb" />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'external-multiple'}
  <button type="button" onclick={() => (multiVal = [33, 72])}>set</button>
  <Slider.Root
    value={multiVal}
    onValueChange={(newVal) => (multiVal = newVal as number[])}
    style={{ width: '100px' }}
  >
    <Slider.Control data-testid="control">
      <Slider.Track>
        <Slider.Indicator />
        <Slider.Thumb data-testid="thumb-0" />
        <Slider.Thumb data-testid="thumb-1" />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'external-out-of-bounds'}
  <button type="button" onclick={() => (oobVal = 119.9)}>max</button>
  <button type="button" onclick={() => (oobVal = -7.31)}>min</button>
  <Slider.Root
    value={oobVal}
    onValueChange={(newVal) => (oobVal = newVal as number)}
    min={0}
    max={100}
    style={{ width: '100px' }}
  >
    <Slider.Control data-testid="control">
      <Slider.Track>
        <Slider.Indicator />
        <Slider.Thumb data-testid="thumb" />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'ssr-single'}
  <Slider.Root defaultValue={30} style={{ width: '100px' }}>
    <Slider.Value />
    <Slider.Control>
      <Slider.Track>
        <Slider.Indicator />
        <Slider.Thumb data-testid="thumb" />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'ssr-edge-single'}
  <Slider.Root defaultValue={30} thumbAlignment="edge" style={{ width: '100px' }}>
    <Slider.Value />
    <Slider.Control>
      <Slider.Track>
        <Slider.Indicator />
        <Slider.Thumb data-testid="thumb" />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'ssr-edge-multiple'}
  <Slider.Root defaultValue={[30, 40]} thumbAlignment="edge" style={{ width: '100px' }}>
    <Slider.Value />
    <Slider.Control>
      <Slider.Track>
        <Slider.Thumb index={0} data-testid="thumb" />
        <Slider.Thumb index={1} data-testid="thumb" />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'ssr-multiple'}
  <Slider.Root defaultValue={[30, 40]} style={{ width: '100px' }}>
    <Slider.Value />
    <Slider.Control>
      <Slider.Track>
        <Slider.Thumb index={0} data-testid="thumb" />
        <Slider.Thumb index={1} data-testid="thumb" />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{/if}
