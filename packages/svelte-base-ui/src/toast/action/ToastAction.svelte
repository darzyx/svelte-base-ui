<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import { useToastRootContext } from '../ToastContext.svelte.js';
  import { isRenderableNode } from '../utils/isRenderableNode.js';
  import type { ToastActionProps, ToastActionState } from '../types.js';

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

  const componentState = $derived<ToastActionState>({ type: root.toast.type });
  const enabled = $derived(
    actionChildren !== undefined ? isRenderableNode(actionChildren) : children !== undefined,
  );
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
  props={[restProps, restActionProps, getButtonProps]}
>
  {#if actionChildren !== undefined}
    {actionChildren}
  {:else if children}
    {@render children()}
  {/if}
</Render>
