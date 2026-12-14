<script lang="ts">
  import { isHTMLElement } from '@floating-ui/utils/dom';
  import { Render } from '../../use-render/index.js';
  import { createLabel, getControlById } from '../../internals/labelable-provider/index.js';
  import {
    sliderStateAttributesMapping,
    useSliderRootContext,
  } from '../SliderContext.svelte.js';
  import type { SliderLabelProps } from '../types.js';

  let {
    id: _ignoredId,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: SliderLabelProps = $props();

  const slider = useSliderRootContext();
  const id = $derived(slider.rootLabelId);

  function focusElementWithVisible(el: HTMLElement): void {
    el.focus({ focusVisible: true } as Parameters<HTMLElement['focus']>[0]);
  }

  const label = createLabel({
    id: () => id,
    native: () => false,
    setLabelId: (nextId) => slider.setLabelId(nextId),
    focusControl(event, controlId) {
      if (controlId) {
        const controlElement = getControlById(event.currentTarget as Element, controlId);
        if (isHTMLElement(controlElement)) {
          focusElementWithVisible(controlElement);
          return;
        }
      }

      const fallbackInputs = slider.controlElement?.querySelectorAll('input[type="range"]');
      const fallbackInput = fallbackInputs?.length === 1 ? fallbackInputs[0] : null;
      if (isHTMLElement(fallbackInput)) {
        focusElementWithVisible(fallbackInput);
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
