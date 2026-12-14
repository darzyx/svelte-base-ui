<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createLabel } from '../../internals/labelable-provider/index.js';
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

  const label = createLabel({
    id: () => id,
    native: () => false,
    setLabelId: (nextId) => slider.setLabelId(nextId),
    focusControl() {
      if (!slider.disabled) {
        slider.focusThumb(slider.lastUsedThumbIndex >= 0 ? slider.lastUsedThumbIndex : 0);
      }
    },
  });

  const renderProps = $derived([label.props, restProps]);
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
