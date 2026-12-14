<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useToastRootContext } from '../ToastContext.svelte.js';
  import type { ToastTitleProps } from '../types.js';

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

  $effect.pre(() => {
    root.setTitleId(id);
    return () => {
      if (root.titleId === id) {
        root.setTitleId(undefined);
      }
    };
  });

  const componentState = $derived({ type: root.toast.type });
  const hasContent = $derived(Boolean(children || root.toast.title));
</script>

<Render
  defaultTagName="h2"
  enabled={hasContent}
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
    {root.toast.title}
  {/if}
</Render>
