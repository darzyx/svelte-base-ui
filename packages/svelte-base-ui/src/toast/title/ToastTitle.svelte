<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useToastRootContext } from '../ToastContext.svelte.js';
  import { isRenderableNode } from '../utils/isRenderableNode.js';
  import type { ToastTitleProps, ToastTitleState } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ToastTitleProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);
  const root = useToastRootContext();

  const fallbackContent = $derived(root.toast.title);
  const shouldRender = $derived(children !== undefined || isRenderableNode(fallbackContent));

  $effect.pre(() => {
    if (!shouldRender) {
      return undefined;
    }
    const currentId = id;
    root.setTitleId(currentId);
    return () => {
      root.clearTitleId(currentId);
    };
  });

  const componentState = $derived<ToastTitleState>({ type: root.toast.type });
</script>

<Render
  defaultTagName="h2"
  enabled={shouldRender}
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  props={[{ id }, restProps]}
>
  {#if children}
    {@render children()}
  {:else}
    {fallbackContent}
  {/if}
</Render>
