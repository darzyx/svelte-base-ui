<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { useDrawerProviderContext } from '../DrawerContext.svelte.js';
  import type { DrawerIndentBackgroundProps, DrawerIndentBackgroundState } from '../types.js';

  const indentBgMapping: StateAttributesMapping<DrawerIndentBackgroundState> = {
    active(value) {
      return value ? { 'data-active': '' } : { 'data-inactive': '' };
    },
  };

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: DrawerIndentBackgroundProps = $props();

  const provider = useDrawerProviderContext();

  const componentState = $derived<DrawerIndentBackgroundState>({
    active: provider?.active ?? false,
  });

  const renderProps = $derived([
    {
      style: {
        '--drawer-swipe-progress': String(provider?.swipeProgress ?? 0),
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={indentBgMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
