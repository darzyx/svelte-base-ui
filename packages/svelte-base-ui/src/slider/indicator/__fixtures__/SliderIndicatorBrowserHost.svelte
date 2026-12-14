<script lang="ts">
  import { DirectionProvider, type TextDirection } from '../../../direction-provider/index.js';
  import { Slider } from '../../index.js';

  export interface SliderIndicatorBrowserHostProps {
    axis: 'horizontal-ltr' | 'horizontal-rtl' | 'vertical-ltr';
    alignment: 'center' | 'edge';
    valueShape: 'single' | 'range';
  }

  let { axis, alignment, valueShape }: SliderIndicatorBrowserHostProps = $props();

  const vertical = $derived(axis === 'vertical-ltr');
  const direction = $derived<TextDirection>(axis === 'horizontal-rtl' ? 'rtl' : 'ltr');
  const range = $derived(valueShape === 'range');
  const edge = $derived(alignment === 'edge');
</script>

<div dir={direction}>
  <DirectionProvider {direction}>
    <Slider.Root
      defaultValue={range ? [30, 70] : 30}
      orientation={vertical ? 'vertical' : 'horizontal'}
      thumbAlignment={edge ? 'edge' : 'center'}
      style={vertical ? { height: '100px' } : { width: '100px' }}
    >
      <Slider.Control
        style={vertical ? { height: '100%' } : { width: '100%' }}
        data-testid="control"
      >
        <Slider.Track style={vertical ? { height: '100%' } : { width: '100%' }}>
          <Slider.Indicator data-testid="indicator" />
          <Slider.Thumb style={{ width: '10px', height: '10px' }} />
          {#if range}
            <Slider.Thumb style={{ width: '10px', height: '10px' }} />
          {/if}
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  </DirectionProvider>
</div>
