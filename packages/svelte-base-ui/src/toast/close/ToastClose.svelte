<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import {
    useToastProviderContext,
    useToastRootContext,
  } from '../ToastContext.svelte.js';
  import type { ToastCloseProps } from '../types.js';

  let {
    nativeButton = true,
    disabled = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ToastCloseProps = $props();

  const store = useToastProviderContext();
  const root = useToastRootContext();

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  const componentState = $derived({ type: root.toast.type });

  const renderProps = $derived([
    {
      onclick() {
        if (disabled) return;
        store.close(root.toast.id);
      },
    },
    restProps,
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
