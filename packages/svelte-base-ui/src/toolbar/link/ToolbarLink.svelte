<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createCompositeItem } from '../../internals/composite/index.js';
  import { useToolbarRootContext } from '../root/ToolbarRootContext.svelte.js';
  import type {
    ToolbarLinkProps,
    ToolbarLinkState,
    ToolbarRootItemMetadata,
  } from '../types.js';

  const TOOLBAR_LINK_METADATA: ToolbarRootItemMetadata = {
    disabled: false,
    focusableWhenDisabled: true,
  };

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLAnchorElement | null | undefined>(),
    children,
    ...restProps
  }: ToolbarLinkProps = $props();

  const root = useToolbarRootContext();

  const compositeItem = createCompositeItem<ToolbarRootItemMetadata>({
    metadata: () => TOOLBAR_LINK_METADATA,
  });

  const componentState = $derived<ToolbarLinkState>({
    orientation: root.orientation,
  });

  const renderProps = $derived([compositeItem.getProps(), restProps]);
</script>

<Render
  defaultTagName="a"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
