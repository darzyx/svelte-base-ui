<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import {
    createCompositeRoot,
    type CompositeMetadata,
  } from '../../internals/composite/index.js';
  import { setToolbarRootContext } from './ToolbarRootContext.svelte.js';
  import type {
    ToolbarRootItemMetadata,
    ToolbarRootProps,
    ToolbarRootState,
  } from '../types.js';

  let {
    disabled = false,
    loopFocus = true,
    orientation = 'horizontal',
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: ToolbarRootProps = $props();

  let rootEl = $state.raw<HTMLDivElement | null>(null);
  let itemMap = $state.raw(new Map<HTMLElement, CompositeMetadata<ToolbarRootItemMetadata>>());

  const disabledIndices = $derived.by(() => {
    const output: number[] = [];
    for (const meta of itemMap.values()) {
      if (meta.disabled && !meta.focusableWhenDisabled) {
        output.push(meta.index);
      }
    }
    return output;
  });

  const composite = createCompositeRoot<ToolbarRootItemMetadata>({
    orientation: () => orientation,
    loopFocus: () => loopFocus,
    disabledIndices: () => disabledIndices,
    onMapChange: (nextMap) => {
      itemMap = nextMap;
    },
    getRootElement: () => rootEl,
  });

  setToolbarRootContext({
    get disabled() {
      return disabled;
    },
    get orientation() {
      return orientation;
    },
  });

  const componentState = $derived<ToolbarRootState>({
    disabled,
    orientation,
  });

  const renderProps = $derived([
    composite.props,
    {
      'aria-orientation': orientation,
      role: 'toolbar',
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  onRef={(node) => {
    rootEl = node;
  }}
  props={renderProps}
>
  {@render children?.()}
</Render>
