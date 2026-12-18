<script lang="ts">
  import { isHTMLElement } from '@floating-ui/utils/dom';
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createLabel, getControlById } from '../../internals/labelable-provider/index.js';
  import { sliderStateAttributesMapping, useSliderRootContext } from '../SliderContext.svelte.js';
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
  let renderedId = $state<string | null | undefined>(undefined);
  const id = $derived(
    render
      ? renderedId !== undefined
        ? (renderedId ?? undefined)
        : slider.rootLabelId
      : slider.rootLabelId,
  );

  const idObserverAttachment: Attachment<HTMLElement> = (node) => {
    const sync = () => {
      const next = node.getAttribute('id');
      untrack(() => {
        renderedId = next;
      });
    };
    sync();
    if (typeof MutationObserver === 'undefined') {
      return () => {
        untrack(() => {
          renderedId = undefined;
        });
      };
    }
    const observer = new MutationObserver(sync);
    observer.observe(node, { attributes: true, attributeFilter: ['id'] });
    return () => {
      observer.disconnect();
      untrack(() => {
        renderedId = undefined;
      });
    };
  };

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
  attachment={render ? idObserverAttachment : undefined}
  props={renderProps}
>
  {@render children?.()}
</Render>
