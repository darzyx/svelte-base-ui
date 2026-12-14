<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import {
    sliderStateAttributesMapping,
    useSliderRootContext,
  } from '../SliderContext.svelte.js';
  import type { SliderLabelProps } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: SliderLabelProps = $props();

  const slider = useSliderRootContext();
  const id = $derived(idProp ?? slider.rootLabelId);

  $effect.pre(() => {
    slider.setLabelId(id);
    return () => {
      slider.setLabelId(undefined);
    };
  });

  const renderProps = $derived([
    {
      id,
      onclick() {
        if (!slider.disabled) {
          slider.focusThumb(slider.lastUsedThumbIndex >= 0 ? slider.lastUsedThumbIndex : 0);
        }
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={slider.state}
  stateAttributesMapping={sliderStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
