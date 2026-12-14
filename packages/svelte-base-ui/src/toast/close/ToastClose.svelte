<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import {
    useToastProviderContext,
    useToastRootContext,
  } from '../ToastContext.svelte.js';
  import type { ToastCloseProps, ToastCloseState } from '../types.js';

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

  let hasFocus = $state(false);

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  const componentState = $derived<ToastCloseState>({ type: root.toast.type });

  const renderProps = $derived([
    {
      'aria-hidden': !root.expanded && !hasFocus,
      onclick() {
        if (disabled) return;
        store.closeToast(root.toast.id);
      },
      onfocus() {
        hasFocus = true;
      },
      onblur() {
        hasFocus = false;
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
