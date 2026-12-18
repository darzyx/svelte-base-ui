<script lang="ts">
  import { Slider } from '../../index.js';

  export interface SliderValueHostProps {
    defaultValue?: number | readonly number[];
    max?: number | undefined;
    format?: Intl.NumberFormatOptions | undefined;
    withThumbs?: boolean;
    onRenderChildren?: (formattedValues: string[], values: readonly number[]) => void;
  }

  let {
    defaultValue = 40,
    max,
    format,
    withThumbs = false,
    onRenderChildren,
  }: SliderValueHostProps = $props();
</script>

<Slider.Root {defaultValue} {max} {format}>
  {#if onRenderChildren}
    <Slider.Value data-testid="output">
      {#snippet children(formattedValues, values)}
        {@const _ = onRenderChildren(formattedValues, values)}
        {formattedValues.join(', ')}
      {/snippet}
    </Slider.Value>
  {:else}
    <Slider.Value data-testid="output" />
  {/if}
  {#if withThumbs}
    <Slider.Control>
      <Slider.Thumb index={0} />
      <Slider.Thumb index={1} />
    </Slider.Control>
  {/if}
</Slider.Root>
