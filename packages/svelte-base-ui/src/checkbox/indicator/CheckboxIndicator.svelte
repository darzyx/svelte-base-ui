<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createTransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { transitionStatusMapping } from '../../internals/stateAttributesMapping.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { getCheckboxStateAttributesMapping } from '../utils/getCheckboxStateAttributesMapping.js';
  import { useCheckboxRootContext } from '../root/CheckboxRootContext.svelte.js';
  import type { CheckboxIndicatorProps, CheckboxIndicatorState } from '../types.js';

  let {
    keepMounted = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLSpanElement | null | undefined>(),
    children,
    ...restProps
  }: CheckboxIndicatorProps = $props();

  const getRootState = useCheckboxRootContext();
  const rootState = $derived(getRootState());
  const rendered = $derived(rootState.checked || rootState.indeterminate);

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

  const componentState = $derived<CheckboxIndicatorState>({
    ...rootState,
    transitionStatus: transition.transitionStatus,
  });

  const stateAttributesMapping = $derived<StateAttributesMapping<CheckboxIndicatorState>>({
    ...getCheckboxStateAttributesMapping(rootState),
    ...transitionStatusMapping,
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
