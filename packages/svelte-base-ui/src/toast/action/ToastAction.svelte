<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import { useToastRootContext } from '../ToastContext.svelte.js';
  import type { ToastActionProps } from '../types.js';

  let {
    nativeButton = true,
    disabled = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ToastActionProps = $props();

  const root = useToastRootContext();
  const actionProps = $derived(root.toast.actionProps);
  const { children: actionChildren, ...restActionProps } = $derived(actionProps ?? {});

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  const componentState = $derived({ type: root.toast.type });
  const enabled = $derived(Boolean(children || actionChildren));
</script>

<Render
  defaultTagName="button"
  {enabled}
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={buttonAttachment}
  props={[restActionProps, restProps, getButtonProps]}
>
  {#if children}
    {@render children()}
  {:else}
    {actionChildren}
  {/if}
</Render>
