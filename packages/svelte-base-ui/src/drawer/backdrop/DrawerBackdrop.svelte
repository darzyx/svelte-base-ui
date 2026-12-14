<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { inertValue } from '../../utils/inertValue.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import { useDialogRootContext } from '../../dialog/root/DialogRootContext.svelte.js';
  import { useDrawerRootContext } from '../DrawerContext.svelte.js';
  import type { DrawerBackdropProps, DrawerBackdropState } from '../types.js';

  const backdropMapping: StateAttributesMapping<DrawerBackdropState> = {
    ...popupTransitionStateMapping,
    swiping(value) {
      return value ? { 'data-swiping': '' } : null;
    },
  };

  let {
    forceRender = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: DrawerBackdropProps = $props();

  const dialog = useDialogRootContext();
  const drawer = useDrawerRootContext();

  const enabled = $derived(forceRender || !dialog.nested);

  const componentState = $derived<DrawerBackdropState>({
    open: dialog.open,
    swiping: drawer.swiping,
    transitionStatus: dialog.transitionStatus,
  });

  const renderProps = $derived([
    {
      role: 'presentation',
      hidden: !dialog.mounted,
      inert: inertValue(!dialog.open),
      style: {
        userSelect: 'none',
        WebkitUserSelect: 'none',
        '--drawer-swipe-progress': String(drawer.swipeProgress),
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {enabled}
  {render}
  state={componentState}
  stateAttributesMapping={backdropMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
