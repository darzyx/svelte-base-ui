<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import { useSelectRootContext } from '../SelectContext.svelte.js';
  import type { SelectBackdropProps, SelectBackdropState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectBackdropProps = $props();

  const store = useSelectRootContext();

  const componentState = $derived<SelectBackdropState>({
    open: store.open,
    transitionStatus: store.transitionStatus,
  });

  const renderProps = $derived([
    {
      role: 'presentation',
      hidden: !store.mounted,
      inert: !store.open ? true : undefined,
      style: {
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
