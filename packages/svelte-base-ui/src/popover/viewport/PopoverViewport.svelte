<script lang="ts">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
  import { popupViewportStateMapping } from '../../utils/popupStateMapping.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';
  import type { PopoverViewportProps, PopoverViewportState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: PopoverViewportProps = $props();

  const store = usePopoverRootContext();

  let previousTriggerEl: Element | null = null;
  let activationDirection = $state<string | undefined>(undefined);
  let transitioning = $state(false);

  $effect.pre(() => {
    const activeEl = store.activeTriggerElement;
    if (!store.open) {
      previousTriggerEl = null;
      activationDirection = undefined;
      transitioning = false;
      return;
    }

    if (previousTriggerEl && activeEl && previousTriggerEl !== activeEl) {
      const prevRect = previousTriggerEl.getBoundingClientRect();
      const nextRect = activeEl.getBoundingClientRect();
      const dx = nextRect.left - prevRect.left;
      const dy = nextRect.top - prevRect.top;
      if (Math.abs(dx) >= Math.abs(dy)) {
        activationDirection = dx > 0 ? 'right' : dx < 0 ? 'left' : undefined;
      } else {
        activationDirection = dy > 0 ? 'down' : dy < 0 ? 'up' : undefined;
      }
      transitioning = true;
    }
    previousTriggerEl = untrack(() => activeEl);
  });

  const componentState = $derived<PopoverViewportState>({
    activationDirection,
    transitioning,
    instant: store.instantType,
  });

  const renderProps = $derived([restProps]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={popupViewportStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  <div data-current="">
    {@render children?.()}
  </div>
</Render>
