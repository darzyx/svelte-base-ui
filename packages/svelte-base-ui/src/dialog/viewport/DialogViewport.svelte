<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import { useDialogRootContext } from '../root/DialogRootContext.svelte.js';
  import type { DialogViewportProps, DialogViewportState } from '../types.js';

  const viewportMapping: StateAttributesMapping<DialogViewportState> = {
    ...popupTransitionStateMapping,
    nestedDialogOpen(value) {
      return value ? { 'data-nested-dialog-open': '' } : null;
    },
  };

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: DialogViewportProps = $props();

  const store = useDialogRootContext();

  const componentState = $derived<DialogViewportState>({
    open: store.open,
    nested: store.nested,
    nestedDialogOpen: store.nestedDialogOpen,
    transitionStatus: store.transitionStatus,
  });

  const renderProps = $derived([
    {
      role: 'presentation',
      hidden: !store.mounted,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={viewportMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
