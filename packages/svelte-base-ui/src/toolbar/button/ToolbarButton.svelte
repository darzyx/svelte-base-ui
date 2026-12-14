<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createCompositeItem } from '../../internals/composite/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import { useToolbarRootContext } from '../root/ToolbarRootContext.svelte.js';
  import { useToolbarGroupContext } from '../group/ToolbarGroupContext.svelte.js';
  import type {
    ToolbarButtonProps,
    ToolbarButtonState,
    ToolbarRootItemMetadata,
  } from '../types.js';

  let {
    disabled: disabledProp = false,
    focusableWhenDisabled = true,
    nativeButton = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ToolbarButtonProps = $props();

  const root = useToolbarRootContext();
  const group = useToolbarGroupContext();

  const disabled = $derived(root.disabled || Boolean(group?.disabled) || disabledProp);

  const compositeItem = createCompositeItem<ToolbarRootItemMetadata>({
    metadata: () => ({ disabled, focusableWhenDisabled }),
  });

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    focusableWhenDisabled: () => focusableWhenDisabled,
    native: () => nativeButton,
  });

  const componentState = $derived<ToolbarButtonState>({
    disabled,
    orientation: root.orientation,
    focusable: focusableWhenDisabled,
  });

  const renderProps = $derived([
    compositeItem.getProps(),
    restProps,
    render && disabled ? { disabled: true } : undefined,
    getButtonProps,
  ]);
</script>

<Render
  defaultTagName="button"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={buttonAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
