<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createTransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { stateAttributesMapping } from '../utils/stateAttributesMapping.js';
  import { useRadioRootContext } from '../root/RadioRootContext.svelte.js';
  import type { RadioIndicatorProps, RadioIndicatorState } from '../types.js';

  let {
    keepMounted = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLSpanElement | null | undefined>(),
    children,
    ...restProps
  }: RadioIndicatorProps = $props();

  const getRootState = useRadioRootContext();
  const rootState = $derived(getRootState());
  const rendered = $derived(rootState.checked);

  const transition = createTransitionStatus(() => rendered);
  let indicatorEl = $state.raw<HTMLSpanElement | null>(null);

  createOpenChangeComplete({
    batch: true,
    enabled: () => !rendered,
    open: () => rendered,
    getElement: () => indicatorEl,
    onComplete: () => {
      if (!rendered) {
        transition.setMounted(false);
      }
    },
  });

  const componentState = $derived<RadioIndicatorState>({
    ...rootState,
    transitionStatus: transition.transitionStatus,
  });

  const shouldRender = $derived(keepMounted || transition.mounted);
</script>

<Render
  defaultTagName="span"
  enabled={shouldRender}
  {render}
  state={componentState}
  {stateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  onRef={(node) => {
    indicatorEl = node;
  }}
  props={[restProps]}
>
  {@render children?.()}
</Render>
