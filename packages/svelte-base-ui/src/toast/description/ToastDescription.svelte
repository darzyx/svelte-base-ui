<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useToastRootContext } from '../ToastContext.svelte.js';
  import { isRenderableNode } from '../utils/isRenderableNode.js';
  import type { ToastDescriptionProps, ToastDescriptionState } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ToastDescriptionProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);
  const root = useToastRootContext();

  const fallbackContent = $derived(root.toast.description);
  const shouldRender = $derived(children !== undefined || isRenderableNode(fallbackContent));

  $effect.pre(() => {
    if (!shouldRender) {
      return undefined;
    }
    const currentId = id;
    root.setDescriptionId(currentId);
    return () => {
      root.clearDescriptionId(currentId);
    };
  });

  const componentState = $derived<ToastDescriptionState>({ type: root.toast.type });
</script>

<Render
  defaultTagName="p"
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
