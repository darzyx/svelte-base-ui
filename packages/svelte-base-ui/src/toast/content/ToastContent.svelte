<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { transitionStatusMapping } from '../../internals/stateAttributesMapping.js';
  import {
    useToastProviderContext,
    useToastRootContext,
  } from '../ToastContext.svelte.js';
  import type { ToastContentProps, ToastContentState } from '../types.js';

  const contentMapping: StateAttributesMapping<ToastContentState> = {
    ...transitionStatusMapping,
    expanded(value) {
      return value ? { 'data-expanded': '' } : null;
    },
    limited(value) {
      return value ? { 'data-limited': '' } : null;
    },
    behind(value) {
      return value ? { 'data-behind': '' } : null;
    },
  };

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ToastContentProps = $props();

  const store = useToastProviderContext();
  const root = useToastRootContext();

  const componentState = $derived<ToastContentState>({
    transitionStatus: root.toast.transitionStatus,
    expanded: store.expanded,
    limited: Boolean(root.toast.limited),
    behind: root.behind,
  });
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={contentMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={[restProps]}
>
  {@render children?.()}
</Render>
