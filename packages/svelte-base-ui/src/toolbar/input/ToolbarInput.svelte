<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createCompositeItem } from '../../internals/composite/index.js';
  import { getFocusableWhenDisabledProps } from '../../internals/use-button/index.js';
  import { useToolbarRootContext } from '../root/ToolbarRootContext.svelte.js';
  import { useToolbarGroupContext } from '../group/ToolbarGroupContext.svelte.js';
  import type {
    ToolbarInputProps,
    ToolbarInputState,
    ToolbarRootItemMetadata,
  } from '../types.js';

  let {
    disabled: disabledProp = false,
    focusableWhenDisabled = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLInputElement | null | undefined>(),
    ...restProps
  }: ToolbarInputProps = $props();

  const root = useToolbarRootContext();
  const group = useToolbarGroupContext();

  const disabled = $derived(root.disabled || Boolean(group?.disabled) || disabledProp);

  const compositeItem = createCompositeItem<ToolbarRootItemMetadata>({
    metadata: () => ({ disabled, focusableWhenDisabled }),
  });

  const focusableWhenDisabledProps = $derived(
    getFocusableWhenDisabledProps({
      composite: true,
      disabled,
      focusableWhenDisabled,
      isNativeButton: false,
    }),
  );

  function preventWhenDisabled(event: Event): void {
    if (disabled) {
      event.preventDefault();
    }
  }

  const componentState = $derived<ToolbarInputState>({
    disabled,
    orientation: root.orientation,
    focusable: focusableWhenDisabled,
  });

  const renderProps = $derived([
    compositeItem.getProps(),
    {
      onclick: preventWhenDisabled,
      onpointerdown: preventWhenDisabled,
    },
    restProps,
    focusableWhenDisabledProps,
  ]);
</script>

<Render
  defaultTagName="input"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
/>
