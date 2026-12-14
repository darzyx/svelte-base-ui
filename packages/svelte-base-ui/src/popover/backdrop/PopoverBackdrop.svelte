<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { REASONS } from '../../internals/reasons.js';
  import { inertValue } from '../../utils/inertValue.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';
  import type { PopoverBackdropProps, PopoverBackdropState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: PopoverBackdropProps = $props();

  const store = usePopoverRootContext();

  const componentState = $derived<PopoverBackdropState>({
    open: store.open,
    transitionStatus: store.transitionStatus,
  });

  const renderProps = $derived([
    {
      role: 'presentation',
      hidden: !store.mounted,
      inert: inertValue(!store.open),
      style: {
        pointerEvents: store.openChangeReason === REASONS.triggerHover ? 'none' : undefined,
        userSelect: 'none',
        WebkitUserSelect: 'none',
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={popupTransitionStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
