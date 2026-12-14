<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import { useComboboxRootContext } from '../ComboboxContext.svelte.js';
  import type { ComboboxBackdropProps, ComboboxBackdropState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxBackdropProps = $props();

  const store = useComboboxRootContext();

  const componentState = $derived<ComboboxBackdropState>({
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
