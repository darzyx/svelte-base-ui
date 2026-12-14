<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { useDrawerProviderContext } from '../DrawerContext.svelte.js';
  import type { DrawerIndentProps, DrawerIndentState } from '../types.js';

  const indentMapping: StateAttributesMapping<DrawerIndentState> = {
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
  }: DrawerIndentProps = $props();

  const provider = useDrawerProviderContext();

  const componentState = $derived<DrawerIndentState>({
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
  stateAttributesMapping={indentMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
